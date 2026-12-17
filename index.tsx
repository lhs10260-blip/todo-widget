import { Navigation, Script, WebView, Widget, Text } from "scripting"
import { read, write, reconcile } from "./model"
import { screenHTML } from "./screen"

const touchFix = `
const down = list.onpointerdown
function resetDrag() {
  if (drag) finishDrag({pointerId:drag.id, type:'cancel'})
}
list.onpointerdown = e => {
  if (e.pointerType === 'touch') return
  if (e.isPrimary) resetDrag()
  down(e)
}
const opts = {capture:true, passive:false}
document.addEventListener('touchstart', e => {
  resetDrag()
  const h = e.target.closest('.handle')
  if (!h || !sort || e.touches.length !== 1) return
  e.preventDefault()
  const el = h.parentNode
  const t = e.touches[0]
  drag = {el, idx:siblingsOf(el), id:'touch', finger:t.identifier, y:t.clientY}
  el.classList.add('moving')
}, opts)
function track(e) {
  if (drag?.id !== 'touch') return
  const t = Array.from(e.changedTouches).find(t => t.identifier === drag.finger)
  if (!t) return
  if (e.cancelable) e.preventDefault()
  drag.y = t.clientY
  dragFrame()
  if (e.type === 'touchend') {
    finishDrag({pointerId:'touch', type:'pointerup'})
  }
}
document.addEventListener('touchmove', track, opts)
document.addEventListener('touchend', track, opts)
document.addEventListener('touchcancel', resetDrag, true)
document.addEventListener('visibilitychange', resetDrag)
window.addEventListener('blur', resetDrag)
`

async function run() {
  const web = new WebViewController()
  try {
    await web.addScriptMessageHandler("yansolRead", () => JSON.stringify(read()))
    await web.addScriptMessageHandler("yansolSave", (payload: string) => {
      const {base, next} = JSON.parse(payload)
      const updated = reconcile(JSON.parse(base), JSON.parse(next), read())
      write(updated)
      Widget.reloadAll()
      return JSON.stringify(updated)
    })
    const initial = JSON.stringify(read()).replace(/</g, "\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029")
    const html = screenHTML
      .replace("</script>", () => touchFix + "</script>")
      .replace("/*OPEN_ADD*/false", () => Script.queryParameters?.add === "1" ? "true" : "false")
      .replace("/*INITIAL*/[]", () => initial)
    if (!await web.loadHTML(html)) throw new Error("화면을 열 수 없어요.")
    Script.onResume(event => {
      const add = (event as any).queryParameters?.add === "1"
      web.evaluateJavaScript("window.yansolResume(" + String(add) + "); return true").catch(() => {})
    })
    if (typeof web.setSettings === "function") {
      await web.setSettings({ bounces: false }).catch(() => {})
    }
    await Navigation.present({
      element: <WebView controller={web} />,
      modalPresentationStyle: "fullScreen",
      swipeBackBehavior: "dismiss"
    })
  } catch (error) {
    await Navigation.present(<Text padding={20}>{String(error)}</Text>)
  } finally {
    web.dispose()
    Script.exit()
  }
}
run()
