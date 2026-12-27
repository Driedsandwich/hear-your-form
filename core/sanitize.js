/** Parse only in an inert template, then construct an allowlisted, detached tree. */
const tags = new Set(['div', 'span', 'p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'button', 'input', 'label', 'select', 'option', 'optgroup', 'textarea', 'img', 'fieldset', 'legend', 'form', 'section', 'main', 'nav', 'ul', 'ol', 'li', 'strong', 'em']);
const dropped = new Set(['script', 'style', 'iframe', 'object', 'embed', 'template', 'svg', 'math', 'noscript']);
const attributes = new Set(['id', 'for', 'form', 'role', 'type', 'name', 'value', 'title', 'alt', 'tabindex', 'disabled', 'required', 'readonly', 'checked', 'selected', 'multiple', 'size', 'min', 'max', 'step', 'hidden', 'inert', 'contenteditable', 'placeholder', 'lang', 'dir']);
const aria = new Set(['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-description', 'aria-hidden', 'aria-disabled', 'aria-required', 'aria-readonly', 'aria-checked', 'aria-expanded', 'aria-pressed', 'aria-selected', 'aria-invalid', 'aria-level', 'aria-valuetext', 'aria-valuenow']);
export function parseSafeFragment(html, document) {
  if (html.length > 100_000) throw new Error('HTML must be at most 100,000 characters.');
  const template = document.createElement('template');
  template.innerHTML = html;
  const safeDocument = document.implementation.createHTMLDocument('Local HTML analysis');
  const root = safeDocument.createElement('main');
  safeDocument.body.append(root);
  const warnings = new Set();
  let count = 0;
  function copy(node, parent, depth) {
    if (++count > 4000 || depth > 80) throw new Error('HTML is too complex (maximum 4,000 nodes and depth 80).');
    if (node.nodeType === 3) { parent.append(safeDocument.createTextNode(node.textContent)); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (dropped.has(tag)) { warnings.add(`Removed <${tag}> and its contents.`); return; }
    if (!tags.has(tag)) { warnings.add(`Unwrapped unsupported <${tag}>.`); for (const child of node.childNodes) copy(child, parent, depth + 1); return; }
    const el = safeDocument.createElement(tag);
    for (const attr of node.attributes) {
      if (attributes.has(attr.name) || aria.has(attr.name)) el.setAttribute(attr.name, attr.value);
      else if (tag === 'a' && attr.name === 'href') { el.setAttribute('href', '#local-analysis'); warnings.add('Replaced link destination with a local placeholder.'); }
      else if (attr.name === 'style') {
        // Keep only visibility semantics; no CSS URL, positioning or active content.
        // Parse only these two simple declarations. Some DOM CSS parsers discard
        // an entire declaration list when an unrelated URL value is unsupported.
        const visibility = {};
        for (const declaration of attr.value.split(';')) {
          const match = declaration.trim().match(/^(display|visibility)\s*:\s*([a-z-]+)\s*(?:!important)?$/i);
          if (match) visibility[match[1].toLowerCase()] = match[2].toLowerCase();
        }
        if (visibility.display === 'none' || ['hidden', 'collapse'].includes(visibility.visibility)) el.hidden = true;
        warnings.add('Removed inline styling; preserved display:none / visibility:hidden as hidden.');
      } else warnings.add(`Removed attribute ${attr.name}.`);
    }
    parent.append(el);
    for (const child of node.childNodes) copy(child, el, depth + 1);
  }
  for (const node of template.content.childNodes) copy(node, root, 0);
  return { root, warnings: [...warnings] };
}
