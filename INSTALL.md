# 安裝說明

本文件說明如何安裝和設定 104 搜尋條件紀錄器。

## 系統需求

- **作業系統**: Windows 10/11
- **Python**: 3.8 或更高版本
- **Chrome 瀏覽器**: 最新版本

## 安裝步驟

### 1. 檢查 Python 版本

開啟命令提示字元或 PowerShell，輸入以下指令檢查 Python 版本：

```bash
python --version
```

如果未安裝 Python，請前往 [Python 官網](https://www.python.org/downloads/) 下載並安裝。

### 2. 下載專案

從專案儲存庫下載或複製專案到本機：

```bash
git clone <repository-url>
cd 104搜尋條件紀錄器
```

或直接下載壓縮檔並解壓縮。

### 3. 建立虛擬環境（建議）

建立虛擬環境以隔離專案依賴：

```bash
python -m venv .venv
```

啟動虛擬環境：

**Windows (命令提示字元):**
```bash
.venv\Scripts\activate
```

**Windows (PowerShell):**
```bash
.venv\Scripts\Activate.ps1
```

### 4. 安裝依賴套件

安裝專案所需的 Python 套件：

```bash
pip install -r requirements.txt
```

依賴套件包括：
- `selenium` - 瀏覽器自動化
- `webdriver-manager` - 自動管理 Chrome WebDriver

### 5. 安裝 Chrome 擴充功能

1. 開啟 Chrome 瀏覽器
2. 在網址列輸入 `chrome://extensions/`
3. 開啟右上角的「開發者模式」
4. 點擊「載入未封裝項目」
5. 選擇專案目錄下的 `extension` 資料夾

### 6. 驗證安裝

執行驗證腳本確認安裝是否成功：

```bash
python verify.py
```

如果看到瀏覽器自動開啟並執行測試流程，表示安裝成功。

## 常見問題

### Q: 執行時出現「找不到 ChromeDriver」錯誤？

A: `webdriver-manager` 會自動下載對應的 ChromeDriver。如果仍有問題，請確保：
- Chrome 瀏覽器已正確安裝
- 網路連線正常（需要下載 ChromeDriver）

### Q: 虛擬環境無法啟動？

A: 如果在 PowerShell 中啟動虛擬環境時出現錯誤，請執行以下指令：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Q: Chrome 擴充功能無法載入？

A: 請確認：
- 已開啟「開發者模式」
- 選擇的是 `extension` 資料夾（不是其父目錄）
- `manifest.json` 檔案存在於 `extension` 資料夾中

## 下一步

安裝完成後，請參考 [使用說明](USAGE.md) 了解如何使用本應用程式。
