import { getFocusableElements } from './focus';

it('wraps Tab at visible controls and skips inactive rows and closed sections', () => {
  const panel = document.createElement('div');
  panel.innerHTML = `
    <button tabindex="-1">Inactive</button>
    <a href="#" tabindex="-1">Inactive link</a>
    <button>First</button>
    <input type="hidden">
    <fieldset disabled><input></fieldset>
    <section hidden><button>Hidden</button></section>
    <section inert><button>Background</button></section>
    <div style="display:none"><button>Hidden</button></div>
    <details><summary>More</summary><button>Collapsed</button></details>
    <button>Last</button>
  `;
  document.body.append(panel);
  try {
    expect(getFocusableElements(panel).map(node => node.textContent)).toEqual([
      'First',
      'More',
      'Last'
    ]);
  } finally {
    panel.remove();
  }
});
