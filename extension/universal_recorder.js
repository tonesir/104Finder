/**
 * 104 Search Recorder - Universal Version
 * Compatible with Chrome Extension and Userscript (Tampermonkey)
 */

(function () {
    // Prevent double injection
    if (document.getElementById('search-recorder-root')) return;

    // --- Configuration ---
    const STORAGE_KEY = '104_search_profiles';

    // --- Storage Helper (localStorage for universality) ---
    const Storage = {
        get: () => {
            try {
                return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
            } catch (e) {
                return {};
            }
        },
        set: (data) => {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        }
    };

    // --- DOM Scraper Helper ---
    function getResidenceInfo() {
        // Strategy: 
        // The user interface shows tags like "新北市板橋區(居住地) x"
        // Instead of finding the container, we find ALL elements containing "(居住地)"

        const keySuffixes = ['(居住地)', '(地區)', '(居住地區)'];
        let matchedTexts = [];

        // Walker to find all text nodes
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while (node = walker.nextNode()) {
            const txt = node.textContent;
            for (const suffix of keySuffixes) {
                if (txt.includes(suffix)) {
                    // Extract the location name: "新北市板橋區(居住地)" -> "新北市板橋區"
                    // Usually the text node might contain the "x" trace or be clean
                    // Parent text might be better to verify context

                    // Specific case for 104 tags: They often look like "City(Type)"
                    // We want to capture the whole thing or just the city. 
                    // Let's capture the city name for brevity if possible, or the whole string if safe.

                    // Simple parsing: split by suffix
                    const parts = txt.split(suffix);
                    // parts[0] should be the city name
                    let location = parts[0].trim();

                    // Simplify Location Name (User Request: "新北市板橋" -> "板橋")
                    // Regex to strip administrative prefixes
                    // Matches "新北市", "新北", "台北市", "台北", etc. at the start
                    location = location.replace(/^(?:台北|新北|桃園|台中|台南|高雄|基隆|新竹|嘉義|苗栗|彰化|南投|雲林|屏東|宜蘭|花蓮|台東|澎湖|金門|連江)(?:市|縣)?/g, '');
                    // Remove "區", "市", "鎮", "鄉" at the end if it makes sense (User asked for "板橋" from "板橋區")
                    location = location.replace(/[區市鎮鄉]$/, '');
                    location = location.trim();

                    // Clean up: 104 sometimes puts the city and suffix in simple text
                    // If the text is "新北市板橋區(居住地)", location is now "板橋"
                    // If we found it, add to list if not exists
                    if (location && location.length < 20 && !matchedTexts.includes(location)) {
                        matchedTexts.push(location);
                    }
                }
            }
        }

        if (matchedTexts.length > 0) {
            return matchedTexts.join('、');
        }

        // Fallback: Check Title
        if (document.title.includes(' - ')) {
            // 104 titles often look like "Keyword - Area - 104 Human Bank"
            // Try to extract area from title if DOM fails
            return document.title.split(' - ')[1] || document.title;
        }

        return ""; // Return empty if nothing found, don't use raw title to avoid pollution
    }

    function getJobCategory() {
        // Expand categories based on user feedback
        const categories = ['會計', '記帳', '出納', '業務', '業務助理', '硬體', '總務', '行政', '軟體', '工程師'];

        // 1. Check Title first
        for (const cat of categories) {
            if (document.title.includes(cat)) return cat;
        }

        // 2. Check Standard Inputs (Common in search pages)
        const inputs = document.querySelectorAll('input[type="text"], input[type="search"]');
        for (const input of inputs) {
            if (input.value) {
                for (const cat of categories) {
                    if (input.value.includes(cat)) return cat;
                }
            }
        }

        // 3. Fallback: Scan body for tags
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        let count = 0;
        // Limit scanner to first 2000 nodes to avoid performance hit
        while (node = walker.nextNode()) {
            count++;
            if (count > 2000) break;

            // Skip script/style content if possible (TreeWalker does scan script tags plain text)
            if (node.parentElement && (node.parentElement.tagName === 'SCRIPT' || node.parentElement.tagName === 'STYLE')) continue;

            for (const cat of categories) {
                if (node.textContent.includes(cat)) {
                    return cat;
                }
            }
        }

        return "";
    }

    function getActivityInfo() {
        // Common 104 activity date terms
        const terms = ['1天內', '3天內', '5天內', '7天內', '14天內', '30天內', '本日最新', '三日內', '一週內', '兩週內', '一個月內', '二個月內', '三個月內'];

        // 1. Check checked inputs (Left sidebar filters)
        try {
            const checkedInputs = document.querySelectorAll('input[type="radio"]:checked, input[type="checkbox"]:checked');
            for (const input of checkedInputs) {
                // Get associated text
                let text = "";
                // Try label with for attribute
                if (input.id) {
                    const label = document.querySelector(`label[for="${input.id}"]`);
                    if (label) text = label.innerText;
                }
                // Try parent text
                if (!text && input.parentElement) {
                    text = input.parentElement.innerText;
                }

                if (text) {
                    for (const term of terms) {
                        if (text.includes(term)) return term;
                    }
                }
            }
        } catch (e) { console.error(e); }

        // 2. Scan tags (Top bar)
        // If not found in inputs (e.g. customized range), try text scanning common areas
        // Heuristic: "Activity" usually appears near certain keywords?
        // Simpler: Just check if any of the terms are present in the "Search Conditions" area
        // We assume the user has selected one. A global scan for these specific short terms might be noisy, 
        // but typically "3天內" only appears if selected or as an option.
        // If we see it in a "selected" state, it usually is unique.

        return "";
    }

    // --- UI Construction ---
    function createUI() {
        const root = document.createElement('div');
        root.id = 'search-recorder-root';
        root.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 380px; /* Reduced width as requested */
            background: white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            border-radius: 8px;
            z-index: 99999;
            font-family: sans-serif;
            border: 1px solid #eee;
            overflow: hidden;
            transition: all 0.3s ease;
            font-size: 13px; /* Global font size reduction */
        `;

        // Header
        const header = document.createElement('div');
        header.style.cssText = `
            background: #ff7800;
            color: white;
            padding: 8px 12px; /* Smaller padding */
            font-weight: bold;
            font-size: 13px; /* Smaller font */
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: pointer;
        `;
        header.innerHTML = '<span>📋 104 Search Saver</span><span id="sr-toggle">▼</span>';

        // Body container
        const body = document.createElement('div');
        body.id = 'sr-body';
        body.style.cssText = `
            padding: 10px;
            display: block;
        `;

        // Input Area
        const inputGroup = document.createElement('div');
        inputGroup.style.marginBottom = '8px';
        inputGroup.style.display = 'flex';
        inputGroup.style.alignItems = 'center';
        inputGroup.style.justifyContent = 'space-between';

        inputGroup.innerHTML = `
            <input type="text" id="sr-name" placeholder="Profile Name" style="flex-grow: 1; padding: 4px 8px; border: 1px solid #ccc; border-radius: 4px; margin-right: 5px; font-size: 12px;">
            <button id="sr-save" title="Save Profile" style="width: 30px; height: 30px; padding: 0; background: transparent; border: 1px solid #ddd; border-radius: 50%; cursor: pointer; display:flex; align-items:center; justify-content:center;">
                <div style="width: 12px; height: 12px; background: #e00; border-radius: 50%;"></div>
            </button>
        `;

        // List Area
        const listGroup = document.createElement('ul');
        listGroup.id = 'sr-list';
        listGroup.style.cssText = `
            list-style: none;
            padding: 0;
            margin: 0;
            max-height: 200px;
            overflow-y: auto;
            border-top: 1px solid #eee;
        `;

        // Auto Fill Helper (Updates Name)
        const autoFillName = () => {
            const input = document.getElementById('sr-name');
            // Only auto-fill if user hasn't manually edited (heuristic: empty or matches previous auto-gen pattern?)
            // For now, we insist on functionality: if user changes conditions, they probably want the name to update.
            // But we shouldn't overwrite if they typed a custom name.
            // Compromise: Update if the current value is empty OR matches a detected pattern structure (startWith category?)
            // Simpler: Just update if it differs from the detected new state AND the user hasn't focused it recently?
            // Let's just update if it's currently showing a "default-looking" name or empty.

            if (!input) return;

            const residence = getResidenceInfo();
            const category = getJobCategory();
            const activity = getActivityInfo();

            let defaultName = "";
            if (category) {
                defaultName += category;
                if (residence) defaultName += " (" + residence + ")";
            } else {
                if (residence) defaultName = residence;
            }

            if (activity) {
                defaultName += " [" + activity + "]";
            }

            const cleanName = defaultName.trim();

            // Strategy: Update if empty, or if implicit "auto-update" mode is desired.
            // User complaint: "Title didn't change when left conditions changed".
            // This implies they want it to track.
            if (cleanName && input.value !== cleanName) {
                // Check if user is currently typing? (document.activeElement === input)
                if (document.activeElement !== input) {
                    input.value = cleanName;
                }
            }
        };

        // Mutation Observer for Dynamic Updates
        const observer = new MutationObserver((mutations) => {
            // Debounce slightly
            if (window._srTimeout) clearTimeout(window._srTimeout);
            window._srTimeout = setTimeout(autoFillName, 500);
        });

        // Observe body for changes (filters applied, tags added)
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });

        // Minimize Logic
        let isMinimized = false;
        header.onclick = () => {
            isMinimized = !isMinimized;
            body.style.display = isMinimized ? 'none' : 'block';
            document.getElementById('sr-toggle').innerText = isMinimized ? '▲' : '▼';

            // Trigger auto-fill when opening
            if (!isMinimized) {
                setTimeout(autoFillName, 100);
            }
        };

        // Assemble
        body.appendChild(inputGroup);
        body.appendChild(listGroup);
        root.appendChild(header);
        root.appendChild(body);
        document.body.appendChild(root);

        // Bind Events
        document.getElementById('sr-save').onclick = saveCurrentState;

        renderList();

        // Initial Auto-focus and Pre-fill
        setTimeout(autoFillName, 1500);
    }

    // --- Core Logic ---
    function saveCurrentState() {
        const nameInput = document.getElementById('sr-name');
        let name = nameInput.value.trim();
        const residence = getResidenceInfo();
        const category = getJobCategory();
        const activity = getActivityInfo();

        if (!name) {
            // Generate Default Name (Category + Residence + Activity)
            let defaultName = "";
            if (category) {
                defaultName += category;
                if (residence) defaultName += " (" + residence + ")";
            } else {
                if (residence) defaultName = residence;
            }

            if (activity) {
                defaultName += " [" + activity + "]";
            }

            name = defaultName.trim();

            if (!name) {
                alert('Please enter a name');
                return;
            }
        }

        const state = {
            url: window.location.href,
            summary: residence, // Keep plain residence for tooltip
            timestamp: new Date().toLocaleString()
        };

        const profiles = Storage.get();
        profiles[name] = state;
        Storage.set(profiles);

        nameInput.value = '';
        renderList();
    }

    function loadState(state) {
        if (state.url && state.url !== window.location.href) {
            window.location.href = state.url;
        } else {
            alert('Already on this URL');
        }
    }

    function deleteProfile(name) {
        if (!confirm('Delete ' + name + '?')) return;
        const profiles = Storage.get();
        delete profiles[name];
        Storage.set(profiles);
        renderList();
    }

    function renderList() {
        const list = document.getElementById('sr-list');
        list.innerHTML = '';
        const profiles = Storage.get();
        const names = Object.keys(profiles).sort(); // Sort alphabetically

        if (names.length === 0) {
            list.innerHTML = '<li style="color:#999; text-align:center; padding:10px;">No saved profiles</li>';
            return;
        }

        names.forEach(name => {
            const li = document.createElement('li');
            li.style.cssText = `
                padding: 8px 0;
                border-bottom: 1px solid #f0f0f0;
                display: flex;
                justify-content: space-between;
                align-items: center;
            `;

            const nameSpan = document.createElement('span');

            // Format: Name (Summmary)
            let displayText = name;
            // Only append summary if it's different from the name and exists
            if (profiles[name].summary && profiles[name].summary !== name && !name.includes(profiles[name].summary)) {
                // Shorten summary if extremely long
                let shortSummary = profiles[name].summary;
                if (shortSummary.length > 30) shortSummary = shortSummary.substring(0, 30) + '...';

                // Don't append if it's already in the parentheses (heuristic)
                // The name often contains " (Residence)", so we can check if summary is inside name
                if (!name.includes(shortSummary.replace('...', ''))) {
                    displayText += ` [${shortSummary}]`;
                }
            }

            nameSpan.textContent = displayText;
            nameSpan.style.cssText = `
                font-size: 13px;
                font-weight: 500;
                color: #333;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                max-width: 380px; /* Much Wider text area */
                cursor: pointer;
            `;
            // Set Tooltip to Summary
            nameSpan.title = profiles[name].summary || profiles[name].timestamp;
            nameSpan.onclick = () => loadState(profiles[name]);

            const btnGroup = document.createElement('div');

            const btnApply = document.createElement('button');
            btnApply.textContent = 'Go';
            btnApply.style.cssText = 'font-size: 11px; padding: 2px 6px; background: #4CAF50; color: white; border:none; border-radius:3px; cursor:pointer; margin-right:5px;';
            btnApply.onclick = () => loadState(profiles[name]);

            const btnDel = document.createElement('button');
            btnDel.textContent = '✕';
            btnDel.style.cssText = 'font-size: 11px; padding: 2px 6px; background: #eee; color: #666; border:none; border-radius:3px; cursor:pointer;';
            btnDel.onclick = () => deleteProfile(name);

            btnGroup.appendChild(btnApply);
            btnGroup.appendChild(btnDel);

            li.appendChild(nameSpan);
            li.appendChild(btnGroup);
            list.appendChild(li);
        });
    }

    // --- Init ---
    createUI();

})();
