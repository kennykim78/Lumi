/* The rules sheet over a start screen (frames 93, 107, 146, 158). Back closes the sheet before it leaves the
 * screen, and the focus returns to the button that opened it. All words come from the caller. */

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.body body of the screen under the sheet
 * @param {object} options.opener the button that opened it
 * @param {string} options.title
 * @param {object[]} options.content nodes between the title and the button
 * @param {string} options.done words of the closing button
 */
export function openSheet({ shell, body, opener, title, content, done, doc = document }) {
  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const dim = el('div', 'dim'), sheet = el('div', 'sheet'), heading = el('h3', '', title), button = el('button', 'btn', done);
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', title);
  heading.setAttribute('tabindex', '-1');
  button.type = 'button';
  button.addEventListener('click', shell.cover(() => {
    dim.remove();
    sheet.remove();
    opener.focus();
  }));
  for (const node of [heading, ...content, button]) sheet.appendChild(node);
  body.appendChild(dim);
  body.appendChild(sheet);
  heading.focus({ preventScroll: true });
}
