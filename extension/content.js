// Helper to get current URL state
function getPageState() {
    return {
        url: window.location.href,
        title: document.title,
        timestamp: new Date().toISOString()
    };
}

// Helper to apply state
function applyPageState(state) {
    if (state.url && state.url !== window.location.href) {
        window.location.href = state.url;
    } else {
        console.log("Already on the correct URL or no URL provided.");
    }
}

// Listen for messages from Popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "GET_STATE") {
        sendResponse(getPageState());
    } else if (request.action === "SET_STATE") {
        applyPageState(request.payload);
        sendResponse({ status: "ok" });
    }
    return true;
});
