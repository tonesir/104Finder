import sys
import os
import time

# Add root to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from src import browser, recorder, replayer, storage

def test_workflow():
    print("Starting Browser...")
    driver = browser.get_driver()
    
    # 1. Navigate to a test URL
    print("Navigating to Google...")
    driver.get("https://www.google.com/")
    time.sleep(2)
    original_url = driver.current_url
    print(f"Original URL: {original_url}")
    
    # 2. Record
    print("Recording state...")
    state = recorder.record_state(driver, "Google Test")
    print(f"Captured State: {state}")
    
    # 3. Save
    print("Saving to storage...")
    storage.save_profile("Google Test", state)
    
    # 4. Verify Storage
    loaded_profiles = storage.load_profiles()
    if "Google Test" not in loaded_profiles:
        print("FAIL: Profile not saved!")
        return
    else:
        print("Storage verify PASS.")

    # 5. Change State
    print("Navigating away...")
    driver.get("https://www.example.com/")
    time.sleep(1)
    
    # 6. Replay
    print("Replaying state...")
    replayer.replay_state(driver, loaded_profiles["Google Test"])
    time.sleep(2)
    
    current_url = driver.current_url
    print(f"Current URL: {current_url}")
    
    if "google.com" in current_url:
        print("SUCCESS: State restored!")
    else:
        print("FAIL: URL did not match!")

    print("Closing browser...")
    browser.close_driver()

if __name__ == "__main__":
    try:
        test_workflow()
    except Exception as e:
        print(f"ERROR: {e}")
        browser.close_driver()
