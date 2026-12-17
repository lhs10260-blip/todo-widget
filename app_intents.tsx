import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { update } from "./model"
import type { Change } from "./model"

export const YansolChange = AppIntentManager.register({
  name: "YansolChange",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (p: Change) => {
    update(p)
    await Widget.reloadAll()
  }
})
