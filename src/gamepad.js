const GAMEPAD_SOURCE = Symbol("gamepad");
const gamepadStatus = document.getElementById("gamepad-status");
const gamepadDirections = ["left","right","high","crouch"];
const gamepadButtons = [[4,"block"],[2,"punch"],[1,"kick"],[0,"jump"],[5,"power"],[9,"pause"]];
let activeGamepad = null;
const gamepadStates = new Map();
const gamepadBindings = [null,null];

function suppressGamepadInput() {
  for (const state of gamepadStates.values()) {
    for (const action of state.held) state.suppressed.add(action);
  }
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
  let connected=false, changed=false;
  const detected=new Set();
  for (const device of devices) {
    if (!device?.connected) continue;
    connected=true;
    if (device.mapping!=="standard") continue;
    detected.add(device.index);
    let state=gamepadStates.get(device.index);
    if (!state) {
      changed=true;
      state={held:[],fresh:[],suppressed:new Set()};
      gamepadStates.set(device.index,state);
    }
    const actions=readGamepadActions(device,state.held);
    state.fresh=actions.filter(action=>!state.held.includes(action));
    state.held=actions;
    for (const action of state.suppressed) {
      if (!actions.includes(action)) state.suppressed.delete(action);
    }
  }
  for (const index of gamepadStates.keys()) {
    if (detected.has(index)) continue;
    gamepadStates.delete(index);
    changed=true;
  }
  if (!gamepadStates.has(activeGamepad)) activeGamepad=gamepadStates.keys().next().value ?? null;
  const count=gamepadStates.size;
  const status=count>1 ? `Đã nhận ${count} tay cầm.` : count ? "Đã nhận tay cầm." :
    connected ? "Trình duyệt đang nhận tay cầm ở chế độ gán nút riêng." :
    "Kết nối tay cầm rồi bấm một nút để bắt đầu.";
  if (gamepadStatus.textContent!==status) gamepadStatus.textContent=status;
  if (changed) {
    if (!count) clearGamepadFocus();
    if (screen==="setup" && mode==="offline") updateOfflineSetup();
    if (offlineMatch) updateOfflineShortcuts();
  }
  if (canControlFight()) {
    const seats=offlineMatch ? offlinePlayers : [activeGamepad,null];
    const drivers=seats.map(index=>gamepadStates.get(index));
    if (drivers.some(state=>state?.fresh.length)) document.documentElement.classList.add("gamepad-focus");
    if (waitingForOfflineGamepads() || drivers.some(state=>state?.fresh.includes("pause"))) {
      setPause(true);
      return;
    }
    for (const [side,state] of drivers.entries()) {
      const index=state ? seats[side] : null;
      if (gamepadBindings[side]!==index) setInput(GAMEPAD_SOURCE,[],side);
      gamepadBindings[side]=index;
      setInput(GAMEPAD_SOURCE,state?.held.filter(action=>action!=="pause" && !state.suppressed.has(action)),side);
    }
    return;
  }
  setInput(GAMEPAD_SOURCE);
  setInput(GAMEPAD_SOURCE,[],1);
  const localSetup=screen==="setup" && mode==="offline";
  const joining=localSetup && !document.activeElement?.matches('input[name="offline-controls"]:not(:checked)') ||
    waitingForOfflineGamepads();
  if (joining && !guide.open && !practiceDialog.open) {
    let joined=false;
    for (const [index,state] of gamepadStates) {
      if (state.fresh.includes("jump") && joinOfflinePlayer(index)) joined=true;
    }
    if (joined) {
      document.documentElement.classList.add("gamepad-focus");
      return;
    }
  }
  if (offlineMatch && paused && !guide.open && !practiceDialog.open &&
      offlinePlayers.some(index=>gamepadStates.get(index)?.fresh.includes("pause"))) {
    setPause(false);
    return;
  }
  const menuIndex=offlineMatch || localSetup ? offlinePlayers.find(index=>gamepadStates.has(index)) ?? activeGamepad : activeGamepad;
  const menuAction=gamepadStates.get(menuIndex)?.fresh.find(action=>
    gamepadDirections.includes(action) || ["jump","kick","pause"].includes(action));
  if (menuAction) {
    document.documentElement.classList.add("gamepad-focus");
    handleGamepadMenu(menuAction);
  }
}

function clearGamepadFocus() {
  document.documentElement.classList.remove("gamepad-focus");
}
window.addEventListener("keydown",clearGamepadFocus);
window.addEventListener("pointerdown",clearGamepadFocus);
