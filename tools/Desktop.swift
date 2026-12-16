import AppKit
import WebKit

final class Game: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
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
