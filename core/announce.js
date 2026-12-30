/** A deliberately bounded accessible-name model; no oracle or network dependency. */
const space = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const contentRoles = new Set(['button', 'link', 'heading', 'checkbox', 'radio', 'switch', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'tab', 'treeitem', 'tooltip']);
const roles = new Set([...contentRoles, 'textbox', 'searchbox', 'combobox', 'listbox', 'spinbutton', 'slider', 'img', 'group', 'radiogroup', 'dialog', 'alertdialog', 'progressbar', 'navigation', 'main', 'region', 'form', 'status', 'alert', 'presentation', 'none']);
const interactiveRoles = new Set(['button', 'link', 'checkbox', 'radio', 'switch', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'tab', 'treeitem', 'textbox', 'searchbox', 'combobox', 'listbox', 'spinbutton', 'slider']);
const nameRequiredRoles = new Set([...interactiveRoles, 'img']);

function editableSetting(el) {
  const value = el.getAttribute('contenteditable')?.toLowerCase();
  if (value === 'false') return false;
  if (value === '' || value === 'true' || value === 'plaintext-only') return true;
}
function isEditable(el) {
  for (let node = el; node; node = node.parentElement) {
    const setting = editableSetting(node);
    if (setting !== undefined) return setting;
  }
  return false;
}
function isEditingHost(el) {
  return editableSetting(el) === true && !isEditable(el.parentElement);
}

export function roleOf(el) {
  const explicit = (el.getAttribute('role') || '').split(/\s+/).find(role => roles.has(role));
  // Focusable elements cannot be made presentational by a presentation role.
  if (explicit && !(['none', 'presentation'].includes(explicit) && (el.hasAttribute('tabindex') || /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)))) return explicit;
  const tag = el.tagName.toLowerCase();
  if (/^h[1-6]$/.test(tag)) return 'heading';
  if (tag === 'a' && el.hasAttribute('href')) return 'link';
  if (tag === 'button') return 'button';
  if (tag === 'textarea') return 'textbox';
  if (tag === 'select') return el.multiple || el.size > 1 ? 'listbox' : 'combobox';
  if (tag === 'img') return el.getAttribute('alt') === '' && !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby') ? 'presentation' : 'img';
  if (tag === 'fieldset') return 'group';
  if (tag === 'input') {
    const type = el.type;
    if (type === 'hidden') return null;
    if (['button', 'submit', 'reset', 'image'].includes(type)) return 'button';
    if (['checkbox', 'radio'].includes(type)) return type;
    if (type === 'range') return 'slider';
    if (type === 'number') return 'spinbutton';
    if (type === 'search') return 'searchbox';
    return 'textbox'; // Includes password, as an explicitly documented training approximation.
  }
  if (el.hasAttribute('tabindex') ? isEditable(el) : isEditingHost(el)) return 'textbox';
  return null;
}

function styleOf(el) {
  try { return el.ownerDocument.defaultView?.getComputedStyle(el); } catch { return null; }
}
function locallyHidden(el) {
  const style = styleOf(el);
  return el.hidden || el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('inert') || (el.tagName === 'INPUT' && el.type === 'hidden') || style?.display === 'none' || ['hidden', 'collapse'].includes(style?.visibility);
}
export function isHidden(el) {
  for (let node = el; node?.nodeType === 1; node = node.parentElement) if (locallyHidden(node)) return true;
  return false;
}
function refs(el, attribute) {
  return [...new Set((el.getAttribute(attribute) || '').trim().split(/\s+/).filter(Boolean))].map(id => el.ownerDocument.getElementById(id)).filter(Boolean);
}
function textAlternative(el, ctx = {}) {
  if (!el || el.nodeType !== 1) return '';
  const seen = ctx.seen || new Set();
  if (seen.has(el) || (!ctx.includeHidden && isHidden(el))) return '';
  const next = { ...ctx, seen: new Set([...seen, el]) };
  const referenced = refs(el, 'aria-labelledby');
  if (!ctx.inLabelledBy && referenced.length) {
    return space(referenced.map(ref => textAlternative(ref, { ...next, seen: new Set(seen), inLabelledBy: true, content: true, includeHidden: isHidden(ref) })).join(' '));
  }
  const aria = space(el.getAttribute('aria-label'));
  if (aria) return aria;
  const tag = el.tagName.toLowerCase();
  const role = roleOf(el);
  if (['none', 'presentation'].includes(role) && !ctx.content) return '';
  if (tag === 'img' || (tag === 'input' && el.type === 'image')) {
    if (el.hasAttribute('alt')) return space(el.getAttribute('alt'));
  }
  if (el.labels?.length && !ctx.inLabel) {
    return space([...el.labels].map(label => textAlternative(label, { ...next, content: true, inLabel: true })).join(' '));
  }
  if (tag === 'fieldset') {
    const legend = [...el.children].find(child => child.tagName === 'LEGEND');
    if (legend) return textAlternative(legend, { ...next, content: true });
  }
  if (tag === 'input' && ['button', 'submit', 'reset'].includes(el.type)) {
    if (el.value) return space(el.value);
    if (el.type === 'submit') return 'Submit';
    if (el.type === 'reset') return 'Reset';
  }
  if (ctx.content && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) {
    if (tag === 'select') return space([...el.selectedOptions].map(option => option.textContent).join(' '));
    if (['checkbox', 'radio'].includes(el.type)) return '';
    return el.type === 'password' ? '' : space(el.value);
  }
  if (ctx.content || contentRoles.has(role)) {
    const text = space([...el.childNodes].map(child => {
      if (child.nodeType === 3) return child.textContent;
      if (child.nodeType !== 1 || ['SCRIPT', 'STYLE', 'TEMPLATE'].includes(child.tagName)) return '';
      // Inline text is joined directly; block boundaries contribute spaces.
      const childText = textAlternative(child, { ...next, content: true });
      const display = styleOf(child)?.display;
      return display && !['inline', 'contents'].includes(display) ? ` ${childText} ` : childText;
    }).join(''));
    if (text) return text;
  }
  return space(el.getAttribute('title'));
}

export function computeName(el) { return textAlternative(el); }
export function computeDescription(el) {
  const described = refs(el, 'aria-describedby');
  if (described.length) return space(described.map(ref => textAlternative(ref, { content: true, includeHidden: true, inLabelledBy: true })).join(' '));
  const aria = space(el.getAttribute('aria-description'));
  if (aria) return aria;
  const title = space(el.getAttribute('title'));
  return title && title !== computeName(el) ? title : '';
}

export function isDisabled(el) {
  if (el.matches(':disabled')) return true;
  if (el.tagName !== 'OPTION' && el.tagName !== 'OPTGROUP' && el.tagName !== 'SELECT') return false;
  // jsdom can miss inherited fieldset disabledness on options, optgroups and selects in nested legends.
  for (let parent = el.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName !== 'FIELDSET' || !parent.disabled) continue;
    const legend = [...parent.children].find(child => child.tagName === 'LEGEND');
    if (!legend?.contains(el)) return true;
  }
  return false;
}
function nativeFocusable(el) {
  return (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) && el.type !== 'hidden') ||
    (el.tagName === 'A' && el.hasAttribute('href')) ||
    isEditingHost(el);
}
function tabIndexOf(el) {
  const raw = el.getAttribute('tabindex');
  // Invalid tabindex uses the native default, instead of coercing arbitrary text to zero.
  if (raw !== null && /^[+-]?\d+$/.test(raw.trim())) return Number(raw);
  return nativeFocusable(el) ? 0 : -1;
}
function allElements(root) {
  return [...(root.nodeType === 1 ? [root] : []), ...root.querySelectorAll('*')];
}
function nativeChecked(el) { return Boolean(el.checked); }
function isNamedRadio(el) { return el.tagName === 'INPUT' && el.type === 'radio' && el.name !== ''; }
function checkedFromMarkup(all) {
  const radios = all.filter(isNamedRadio);
  if (!radios.some(radio => radio.hasAttribute('form'))) return nativeChecked;

  // Some DOM implementations update checkedness using ancestor forms instead
  // of form owners. For HTML source, use the last checked radio in each group.
  const checkedByForm = new Map();
  for (const radio of radios) {
    if (!radio.defaultChecked) continue;
    if (!checkedByForm.has(radio.form)) checkedByForm.set(radio.form, new Map());
    checkedByForm.get(radio.form).set(radio.name, radio);
  }
  return el => isNamedRadio(el) ? checkedByForm.get(el.form)?.get(el.name) === el : nativeChecked(el);
}
export function tabOrder(root) { return orderedStops(root, nativeChecked); }
function orderedStops(root, isChecked) {
  // A fieldset can itself receive focus with tabindex even when it disables its controls.
  let elements = allElements(root).filter(el =>
    !isHiddenForKeyboard(el) && (el.tagName === 'FIELDSET' || !isDisabled(el)) && tabIndexOf(el) >= 0);
  // A named radio group is one stop: checked member, or first member in DOM order.
  elements = elements.filter(el => {
    if (!isNamedRadio(el)) return true;
    const group = elements.filter(other => isNamedRadio(other) && other.name === el.name && other.form === el.form);
    return el === (group.find(isChecked) || group[0]);
  });
  return elements.map((element, index) => ({ element, index, tabIndex: tabIndexOf(element) })).sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity) || a.index - b.index).map(item => item.element);
}
function isHiddenForKeyboard(el) {
  // aria-hidden affects the name tree, but does NOT remove a real keyboard stop.
  for (let node = el; node?.nodeType === 1; node = node.parentElement) {
    const style = styleOf(node);
    if (node.hidden || node.hasAttribute('inert') || style?.display === 'none' || ['hidden', 'collapse'].includes(style?.visibility) || (node.tagName === 'INPUT' && node.type === 'hidden')) return true;
  }
  return false;
}
export function statesOf(el) { return describeStates(el, nativeChecked); }
function describeStates(el, isChecked) {
  const states = {};
  if (isDisabled(el) || el.getAttribute('aria-disabled') === 'true') states.disabled = true;
  if (el.required || el.getAttribute('aria-required') === 'true') states.required = true;
  if (el.readOnly || el.getAttribute('aria-readonly') === 'true') states.readonly = true;
  if (['checkbox', 'radio'].includes(roleOf(el))) states.checked = el.getAttribute('aria-checked') ?? isChecked(el);
  for (const state of ['expanded', 'pressed', 'selected', 'invalid']) if (el.hasAttribute(`aria-${state}`)) states[state] = el.getAttribute(`aria-${state}`);
  if (roleOf(el) === 'heading') states.level = el.getAttribute('aria-level') || Number(el.tagName.slice(1)) || undefined;
  if (el.tagName === 'SELECT') states.value = [...el.selectedOptions].map(option => space(option.textContent)).join(', ');
  if (['INPUT', 'TEXTAREA'].includes(el.tagName) && !['password', 'checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'hidden'].includes(el.type)) states.value = el.value;
  if (el.type === 'password' && el.value) states.value = 'protected';
  if (el.hasAttribute('aria-valuetext') || el.hasAttribute('aria-valuenow')) states.value = el.getAttribute('aria-valuetext') || el.getAttribute('aria-valuenow');
  return states;
}
const spokenRoles = { textbox: 'edit text', searchbox: 'search text', combobox: 'combo box', listbox: 'list box', spinbutton: 'spin button', img: 'image', radiogroup: 'radio group' };
export function describeElement(el) { return describe(el, nativeChecked); }
function describe(el, isChecked) {
  const name = computeName(el), role = roleOf(el), description = computeDescription(el), states = describeStates(el, isChecked);
  const parts = [name, spokenRoles[role] || role || 'element'];
  for (const [key, value] of Object.entries(states)) {
    if (key === 'checked') parts.push(value === 'mixed' ? 'partially checked' : value === true || value === 'true' ? 'checked' : 'not checked');
    else if (key === 'expanded') parts.push(value === 'true' ? 'expanded' : 'collapsed');
    else if (key === 'value' && value !== '') parts.push(`value ${value}`);
    else if (key === 'level' && value) parts.push(`level ${value}`);
    else if (value === true || value === 'true') parts.push(key);
    else if (key === 'pressed' && value === 'mixed') parts.push('partially pressed');
    else if (key === 'invalid' && value !== 'false') parts.push(`invalid ${value}`);
  }
  if (description) parts.push(description);
  return { name, role, description, states, utterance: parts.filter(Boolean).join(', ') };
}
function identity(el, index) { return { key: el.id || `element-${index + 1}`, tag: el.tagName.toLowerCase(), id: el.id || null }; }
function suggestion(el) {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) return 'Add a visible <label for="unique-id"> and a matching control id, or wrap the control in <label>.';
  if (el.tagName === 'IMG') return 'Add meaningful alt text; use alt="" only for a decorative image.';
  if (roleOf(el) === 'button') return 'Add visible action text inside a native <button>, or an aria-label for an icon-only button.';
  return 'Add meaningful visible text, aria-labelledby pointing to existing text, or aria-label.';
}
export function analyze(root, { fromMarkup = false } = {}) {
  const all = allElements(root);
  const isChecked = fromMarkup ? checkedFromMarkup(all) : nativeChecked;
  const ordered = orderedStops(root, isChecked);
  const elements = all.filter(el => roleOf(el) && !isHidden(el)).map(el => ({ ...identity(el, all.indexOf(el)), ...describe(el, isChecked), tabbable: ordered.includes(el) }));
  const unnamed = all.filter(el => !isHidden(el) && nameRequiredRoles.has(roleOf(el)) && !computeName(el)).map(el => ({ ...identity(el, all.indexOf(el)), role: roleOf(el), suggestion: suggestion(el) }));
  const unreachable = all.filter(el => !isHidden(el) && !isDisabled(el) && interactiveRoles.has(roleOf(el)) && !ordered.includes(el) && !isNamedRadio(el)).map(el => ({ ...identity(el, all.indexOf(el)), role: roleOf(el), suggestion: 'Prefer a native interactive element. A custom control needs keyboard focus and keyboard activation; adding tabindex alone is insufficient.' }));
  return { schemaVersion: 1, sequence: ordered.map((el, index) => ({ order: index + 1, ...identity(el, all.indexOf(el)), tabIndex: tabIndexOf(el), ...describe(el, isChecked) })), unnamed, unreachable, elements, limitations: ['Educational subset, not a browser accessibility tree or a real screen reader.', 'Only sequential Tab order in light DOM is modeled; composite widgets, Shadow DOM and iframes are unsupported.', 'CSS-generated text, layout-driven visibility and all AccName edge cases are not implemented.'] };
}
