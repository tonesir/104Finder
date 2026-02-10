document.addEventListener('DOMContentLoaded', () => {
    const listEl = document.getElementById('profile-list');
    const emptyMsg = document.getElementById('empty-msg');
    const nameInput = document.getElementById('profileName');
    const saveBtn = document.getElementById('btnSave');
    const statusMsg = document.getElementById('status-msg');

    loadProfiles();

    saveBtn.addEventListener('click', async () => {
        const name = nameInput.value.trim();
        if (!name) {
            showStatus("Please enter a profile name.", "red");
            return;
        }

        // Get current tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return;

        // Ask Content Script for state
        try {
            chrome.tabs.sendMessage(tab.id, { action: "GET_STATE" }, (response) => {
                if (chrome.runtime.lastError) {
                    showStatus("Error: Refresh page and try again.", "red");
                    console.error(chrome.runtime.lastError);
                    return;
                }

                if (response) {
                    saveProfile(name, response);
                }
            });
        } catch (e) {
            console.error(e);
            showStatus("Connection error.", "red");
        }
    });

    function saveProfile(name, state) {
        chrome.storage.local.get(['profiles'], (result) => {
            const profiles = result.profiles || {};
            profiles[name] = state;
            chrome.storage.local.set({ profiles: profiles }, () => {
                showStatus("Profile saved!", "green");
                nameInput.value = '';
                loadProfiles();
            });
        });
    }

    function loadProfiles() {
        chrome.storage.local.get(['profiles'], (result) => {
            const profiles = result.profiles || {};
            const names = Object.keys(profiles);

            listEl.innerHTML = '';

            if (names.length === 0) {
                emptyMsg.style.display = 'block';
            } else {
                emptyMsg.style.display = 'none';
                names.forEach(name => {
                    renderProfileItem(name, profiles[name]);
                });
            }
        });
    }

    function renderProfileItem(name, data) {
        const li = document.createElement('li');
        li.className = 'profile-item';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'profile-name';
        nameSpan.textContent = name;

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'profile-actions';

        const applyBtn = document.createElement('button');
        applyBtn.className = 'btn-apply';
        applyBtn.textContent = 'Apply';
        applyBtn.onclick = () => applyProfile(data);

        const delBtn = document.createElement('button');
        delBtn.className = 'btn-delete';
        delBtn.textContent = 'X';
        delBtn.onclick = () => deleteProfile(name);

        actionsDiv.appendChild(applyBtn);
        actionsDiv.appendChild(delBtn);

        li.appendChild(nameSpan);
        li.appendChild(actionsDiv);

        listEl.appendChild(li);
    }

    async function applyProfile(state) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return;

        chrome.tabs.sendMessage(tab.id, { action: "SET_STATE", payload: state }, (response) => {
            if (chrome.runtime.lastError) {
                // If content script not ready or error, purely navigating might work if just URL
                if (state.url) {
                    chrome.tabs.update(tab.id, { url: state.url });
                }
                return;
            }
            window.close(); // Close popup on success
        });
    }

    function deleteProfile(name) {
        if (!confirm(`Delete profile "${name}"?`)) return;

        chrome.storage.local.get(['profiles'], (result) => {
            const profiles = result.profiles || {};
            delete profiles[name];
            chrome.storage.local.set({ profiles: profiles }, () => {
                loadProfiles();
            });
        });
    }

    function showStatus(msg, color) {
        statusMsg.textContent = msg;
        statusMsg.style.color = color;
        statusMsg.style.display = 'block';
        setTimeout(() => {
            statusMsg.style.display = 'none';
        }, 3000);
    }
});
