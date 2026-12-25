/* What is on show: a screen, and a pile of popups over it. */
const listeners = new Set();
export const ui = { screen: "home", tab: "home", popups: [], props: {} };
const tell = () => listeners.forEach((f) => f());
export const onUi = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
let n = 0;
export function open(name, props = {}) {
  const p = { name, props, key: ++n };
  ui.popups = [...ui.popups, p];
  tell();
  return p;
}
export function close(name) {
  const top = ui.popups.findLast((p) => !p.leaving && (!name || p.name === name));
  if (!top || top.leaving) return;
  top.leaving = true;
  tell();
  setTimeout(() => {
    ui.popups = ui.popups.filter((p) => p !== top);
    tell();
  }, 180);
}
export function swap(name, props) {
  const top = ui.popups.findLast((p) => !p.leaving);
  ui.popups = ui.popups.filter((p) => p !== top);
  open(name, props);
}
export function go(screen, props = {}) {
  ui.screen = screen;
  ui.props = props;
  ui.popups = [];
  tell();
}
export function tab(name) {
  ui.screen = "home";
  ui.tab = name;
  ui.popups = [];
  tell();
}
/** open one after another: each opens when the one before has closed */
export const redraw = tell;
