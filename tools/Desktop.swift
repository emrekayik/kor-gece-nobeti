import GameController
import AppKit
import WebKit

final class Game: NSObject, NSApplicationDelegate, WKScriptMessageHandler {
    func resistance(_ mode: Int) {
        for controller in GCController.controllers() {
            guard let pad = controller.extendedGamepad as? GCDualSenseGamepad else { continue }
            if mode == 0 {
                pad.leftTrigger.setModeOff()
                pad.rightTrigger.setModeOff()
            } else {
                pad.leftTrigger.setModeSlopeFeedback(startPosition: 0.22, endPosition: 0.9, startStrength: 0.08, endStrength: 0.28)
                pad.rightTrigger.setModeSlopeFeedback(startPosition: 0.25, endPosition: 0.9, startStrength: 0.1, endStrength: mode == 5 ? 0.6 : mode == 2 ? 0.15 : 0.35)
            }
        }
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if let mode = message.body as? Int, message.frameInfo.isMainFrame { resistance(mode) }
    }
    func applicationWillTerminate(_ notification: Notification) { resistance(0) }
    func applicationDidResignActive(_ notification: Notification) { resistance(0) }

    var window: NSWindow!
    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name:"resistance")
        config.mediaTypesRequiringUserActionForPlayback = []
        let browser = WKWebView(frame: .zero, configuration: config)
        let size = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1280, height: 800)
        window = NSWindow(contentRect: NSRect(x:0,y:0,width:min(size.width*0.9,1440),height:min(size.height*0.9,900)),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title = "KOR · Gece Nöbeti"
        window.minSize = NSSize(width:760,height:510)
        window.contentView = browser
        window.center()
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(browser)
        let menu = NSMenu()
        let app = NSMenu()
        let item = NSMenuItem()
        menu.addItem(item)
        item.submenu = app
        app.addItem(withTitle:"Tam ekran",action:#selector(NSWindow.toggleFullScreen(_:)),keyEquivalent:"f").keyEquivalentModifierMask = [.control,.command]
        app.addItem(withTitle:"KOR’dan çık",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        NSApp.mainMenu = menu
        NSApp.activate(ignoringOtherApps:true)
        if let url = Bundle.main.url(forResource:"KOR",withExtension:"html") {
            browser.loadFileURL(url,allowingReadAccessTo:url)
        }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}
let game = Game()
let app = NSApplication.shared
app.setActivationPolicy(.regular)
app.delegate = game
app.run()
