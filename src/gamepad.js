const GAMEPAD_SOURCE = Symbol("gamepad");
const gamepadStatus = document.getElementById("gamepad-status");
const gamepadDirections = ["left","right","high","crouch"];
const gamepadButtons = [[4,"block"],[2,"punch"],[1,"kick"],[0,"jump"],[5,"power"],[9,"pause"]];
let activeGamepad = null;
let gamepadHeld = [];
const suppressedGamepadActions = new Set();

function suppressGamepadInput() {
  for (const action of gamepadHeld) suppressedGamepadActions.add(action);
}

function readGamepadActions(controller, previous) {
  const actions=[];
  const down=index=>controller.buttons[index]?.pressed === true;
  const threshold=action=>previous.includes(action) ? .32 : .48;
  const [x=0,y=0]=controller.axes;
  if (down(14) || down(15)) {
    if (down(14)!==down(15)) actions.push(down(14) ? "left" : "right");
  } else if (x < -threshold("left")) actions.push("left");
  else if (x > threshold("right")) actions.push("right");
  if (down(12) || down(13)) {
    if (down(12)!==down(13)) actions.push(down(12) ? "high" : "crouch");
  } else if (y < -threshold("high")) actions.push("high");
  else if (y > threshold("crouch")) actions.push("crouch");
  for (const [index,action] of gamepadButtons) if (down(index)) actions.push(action);
  return actions;
}

function focusGamepadControl(controls,current,direction) {
  const horizontal=direction==="left" || direction==="right";
  const sign=direction==="left" || direction==="high" ? -1 : 1;
  if (horizontal && current.matches("select")) {
    const index=clamp(current.selectedIndex+sign,0,current.options.length-1);
    if (index!==current.selectedIndex && !current.options[index].disabled) {
      current.selectedIndex=index;
      current.dispatchEvent(new Event("change",{bubbles:true}));
    }
    return;
  }
  const center=control=>{
    const box=(control.matches("input[type=radio]") ? control.closest("label") : control).getBoundingClientRect();
    return [box.left+box.width/2,box.top+box.height/2];
  };
  const origin=center(current);
  const axis=horizontal ? 0 : 1;
  let next, best=Infinity;
  for (const control of controls) {
    if (control===current) continue;
    const candidate=center(control);
    const forward=(candidate[axis]-origin[axis])*sign;
    if (forward<=4) continue;
    const offset=Math.abs(candidate[1-axis]-origin[1-axis]);
    const score=forward+offset*2.5;
    if (score<best) {
      next=control;
      best=score;
    }
  }
  next?.focus();
}

function handleGamepadMenu(action) {
  const dialog=guide.open ? guide : practiceDialog.open ? practiceDialog : null;
  if (action==="kick") {
    if (dialog) dialog.close();
    else if (screen==="setup") show("home");
    else if (game?.phase==="matchEnd") show("setup");
    else if (paused) setPause(false);
    return;
  }
  if (action==="pause" && !dialog && screen==="setup") {
    (byId("tower-continue").hidden ? byId("start") : byId("tower-continue")).click();
    return;
  }
  if (action==="pause" && !dialog && screen==="battle" && paused && game?.phase!=="matchEnd") {
    setPause(false);
    return;
  }
  const root=dialog ?? byId(screen);
  const controls=[...root.querySelectorAll("button,input[type=radio],select,summary")].filter(control=>
    !control.matches(":disabled") && !control.closest("[hidden],.touch") && control.getClientRects().length);
  const focused=controls.includes(document.activeElement) ? document.activeElement :
    controls.find(control=>control.matches("#choose,input:checked,#tower-next,#tower-restart,#rematch")) ?? controls[0];
  if (!focused) return;
  if (focused!==document.activeElement) focused.focus();
  if (gamepadDirections.includes(action)) focusGamepadControl(controls,focused,action);
  else if (action==="jump" && focused.matches("select")) focusGamepadControl(controls,focused,"right");
  else if (action==="jump") focused.click();
}

function pollGamepad() {
  if (document.hidden || !document.hasFocus()) return;
  let devices;
  try { devices=navigator.getGamepads?.() ?? []; }
  catch { devices=[]; }
  let controller, connected=false;
  for (const device of devices) {
    if (!device?.connected) continue;
    connected=true;
    if (device.mapping!=="standard") continue;
    if (device.index===activeGamepad) {
      controller=device;
      break;
    }
    controller ??= device;
  }
  const status=controller ? "Đã nhận tay cầm." : connected ? "Trình duyệt đang nhận tay cầm ở chế độ gán nút riêng." :
    "Kết nối tay cầm rồi bấm một nút để bắt đầu.";
  if (gamepadStatus.textContent!==status) gamepadStatus.textContent=status;
  const index=controller?.index ?? null;
  if (index!==activeGamepad) {
    setInput(GAMEPAD_SOURCE);
    activeGamepad=index;
    gamepadHeld=[];
    suppressedGamepadActions.clear();
    if (!controller) document.documentElement.classList.remove("gamepad-focus");
  }
  if (!controller) return;
  const actions=readGamepadActions(controller,gamepadHeld);
  const fresh=actions.filter(action=>!gamepadHeld.includes(action));
  gamepadHeld=actions;
  for (const action of suppressedGamepadActions) {
    if (!actions.includes(action)) suppressedGamepadActions.delete(action);
  }
  if (fresh.length) document.documentElement.classList.add("gamepad-focus");
  if (canControlFight()) {
    if (fresh.includes("pause")) setPause(true);
    else setInput(GAMEPAD_SOURCE,actions.filter(action=>action!=="pause" && !suppressedGamepadActions.has(action)));
    return;
  }
  setInput(GAMEPAD_SOURCE);
  const menuAction=fresh.find(action=>gamepadDirections.includes(action) || ["jump","kick","pause"].includes(action));
  if (menuAction) handleGamepadMenu(menuAction);
}

function clearGamepadFocus() {
  document.documentElement.classList.remove("gamepad-focus");
}
window.addEventListener("keydown",clearGamepadFocus);
window.addEventListener("pointerdown",clearGamepadFocus);
