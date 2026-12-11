// Content scripts cannot be ES modules, so this loader imports the real entry point.
import(chrome.runtime.getURL('src/contentMain.js')).then((m) => m.main());
