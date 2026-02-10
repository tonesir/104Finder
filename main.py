import tkinter as tk
from tkinter import messagebox, simpledialog, ttk
import sys
import os

# Ensure src is in path
sys.path.append(os.path.join(os.path.dirname(__file__), "src"))

from src import browser, storage, recorder, replayer

class Application(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("104 Search Condition Recorder")
        self.geometry("600x400")
        
        self.driver = None
        self.create_widgets()
        self.refresh_profile_list()

    def create_widgets(self):
        # Top Bar: Browser Control
        top_frame = tk.Frame(self)
        top_frame.pack(side=tk.TOP, fill=tk.X, padx=10, pady=10)
        
        self.btn_browser = tk.Button(top_frame, text="Start Browser", command=self.toggle_browser, bg="#dddddd")
        self.btn_browser.pack(side=tk.LEFT)
        
        self.lbl_status = tk.Label(top_frame, text="Browser Status: Stopped", fg="red")
        self.lbl_status.pack(side=tk.LEFT, padx=10)

        # Main Content
        content_frame = tk.Frame(self)
        content_frame.pack(fill=tk.BOTH, expand=True, padx=10, pady=5)

        # Left: Profile List
        list_frame = tk.Frame(content_frame)
        list_frame.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)

        tk.Label(list_frame, text="Saved Profiles").pack(anchor=tk.W)
        
        self.tree = ttk.Treeview(list_frame, columns=("Timestamp",), show="headings")
        self.tree.heading("Timestamp", text="Saved At")
        self.tree.column("Timestamp", width=150)
        self.tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        self.tree.bind("<<TreeviewSelect>>", self.on_select_proflie)

        scrollbar = ttk.Scrollbar(list_frame, orient="vertical", command=self.tree.yview)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        self.tree.configure(yscrollcommand=scrollbar.set)

        # Right: Actions
        action_frame = tk.Frame(content_frame)
        action_frame.pack(side=tk.RIGHT, fill=tk.Y, padx=10)

        self.btn_record = tk.Button(action_frame, text="Record Current State", command=self.record_current, state=tk.DISABLED)
        self.btn_record.pack(fill=tk.X, pady=5)

        self.btn_replay = tk.Button(action_frame, text="Apply Selected Profile", command=self.replay_selected, state=tk.DISABLED)
        self.btn_replay.pack(fill=tk.X, pady=5)

        self.btn_delete = tk.Button(action_frame, text="Delete Profile", command=self.delete_selected, state=tk.DISABLED)
        self.btn_delete.pack(fill=tk.X, pady=5)

    def toggle_browser(self):
        if self.driver:
            # Check if alive
            try:
                self.driver.current_url
                # Is alive, do nothing or focus? 
                # For this simple toggle, let's treat it as "Open" 
                messagebox.showinfo("Info", "Browser is already running.")
            except:
                self.driver = None
                self.update_browser_status(False)
        else:
            try:
                self.driver = browser.get_driver()
                self.driver.get("https://www.104.com.tw/") # Start somewhere
                self.update_browser_status(True)
            except Exception as e:
                messagebox.showerror("Error", f"Failed to start browser: {e}")

    def update_browser_status(self, is_running):
        if is_running:
            self.lbl_status.config(text="Browser Status: Running", fg="green")
            self.btn_browser.config(text="Browser Running", state=tk.DISABLED)
            self.btn_record.config(state=tk.NORMAL)
        else:
            self.lbl_status.config(text="Browser Status: Stopped", fg="red")
            self.btn_browser.config(text="Start Browser", state=tk.NORMAL)
            self.btn_record.config(state=tk.DISABLED)

    def refresh_profile_list(self):
        # Clear
        for item in self.tree.get_children():
            self.tree.delete(item)
        
        # Load
        profiles = storage.load_profiles()
        # Profiles is dict {name: data}
        for name, data in profiles.items():
            # Tree item text is the name
            timestamp = data.get("timestamp", "")
            self.tree.insert("", tk.END, text=name, values=(timestamp,))

    def record_current(self):
        if not self.driver:
            messagebox.showerror("Error", "Browser is not running.")
            return

        # Prompt for name
        name = simpledialog.askstring("Save Profile", "Enter a name for this search condition:")
        if not name:
            return

        try:
            state = recorder.record_state(self.driver, name)
            storage.save_profile(name, state)
            self.refresh_profile_list()
            messagebox.showinfo("Success", f"Profile '{name}' saved.")
        except Exception as e:
            messagebox.showerror("Error", f"Failed to record state: {e}")

    def on_select_proflie(self, event):
        selected = self.tree.selection()
        if selected:
            self.btn_replay.config(state=tk.NORMAL)
            self.btn_delete.config(state=tk.NORMAL)
        else:
            self.btn_replay.config(state=tk.DISABLED)
            self.btn_delete.config(state=tk.DISABLED)

    def replay_selected(self):
        selected_item = self.tree.selection()
        if not selected_item:
            return
        
        name = self.tree.item(selected_item[0])['text']
        profiles = storage.load_profiles()
        profile = profiles.get(name)
        
        if not profile:
            messagebox.showerror("Error", "Profile not found.")
            return

        if not self.driver:
            # Try to auto-start?
            if messagebox.askyesno("Browser", "Browser not started. Start it now?"):
                self.toggle_browser()
            else:
                return

        try:
            replayer.replay_state(self.driver, profile)
        except Exception as e:
            messagebox.showerror("Error", f"Failed to replay: {e}")

    def delete_selected(self):
        selected_item = self.tree.selection()
        if not selected_item:
            return
        
        name = self.tree.item(selected_item[0])['text']
        if messagebox.askyesno("Confirm", f"Delete profile '{name}'?"):
            storage.delete_profile(name)
            self.refresh_profile_list()

if __name__ == "__main__":
    app = Application()
    app.mainloop()
