# 104 搜尋條件紀錄器

一個用於記錄和還原 104 人力銀行搜尋條件的桌面應用程式。

## 專案簡介

104 搜尋條件紀錄器是一個基於 Python 的桌面應用程式，讓使用者可以輕鬆地記錄、儲存和還原 104 人力銀行的搜尋條件設定。透過 Selenium 自動化瀏覽器操作，您可以快速切換不同的搜尋條件，提高求職效率。

## 功能特色

- **瀏覽器自動化控制** - 使用 Selenium 自動化 Chrome 瀏覽器
- **狀態錄製** - 一鍵記錄當前瀏覽器的搜尋條件狀態
- **設定儲存** - 將搜尋條件儲存到本地 JSON 檔案
- **狀態還原** - 快速載入並應用已儲存的搜尋條件
- **設定管理** - 刪除不需要的設定檔
- **圖形化介面** - 使用 Tkinter 提供友善的使用者介面

## 專案結構

```
104搜尋條件紀錄器/
├── main.py                 # 主程式 - Tkinter GUI 應用程式
├── verify.py               # 驗證腳本 - 測試工作流程
├── requirements.txt        # Python 依賴套件
├── profiles.json           # 儲存的搜尋條件設定檔
├── README.md               # 專案說明文件
├── INSTALL.md              # 安裝說明文件
├── USAGE.md                # 使用說明文件
│
├── extension/              # Chrome 擴充功能
│   ├── manifest.json       # 擴充功能設定檔
│   ├── popup.html          # 彈出視窗介面
│   ├── popup.js            # 彈出視窗邏輯
│   ├── content.js          # 內容腳本
│   └── universal_recorder.js # 通用錄製器
│
└── .venv/                  # Python 虛擬環境
```

## 技術架構

- **GUI**: Tkinter (Python 標準庫)
- **瀏覽器自動化**: Selenium + webdriver-manager
- **資料儲存**: JSON 格式
- **擴充功能**: Chrome Extension (JavaScript)

## 快速開始

詳細的安裝和使用說明，請參考：

- [安裝說明](INSTALL.md)
- [使用說明](USAGE.md)

## 授權

本專案僅供學習和個人使用。
