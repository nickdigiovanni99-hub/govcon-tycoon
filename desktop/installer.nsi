; GovCon Tycoon Windows installer: one click, installs for the current user, adds desktop and Start menu shortcuts.
; Build: makensis -DSRC="dist/GovCon Tycoon-win32-x64" -DVER=0.4.4 installer.nsi
Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
Name "GovCon Tycoon"
!define MUI_ICON "icon\icon.ico"
!define MUI_UNICON "icon\icon.ico"
OutFile "dist/GovCon-Tycoon-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\GovCon Tycoon"
RequestExecutionLevel user
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "GovCon Tycoon"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "FileDescription" "GovCon Tycoon installer"
!define MUI_FINISHPAGE_RUN "$INSTDIR\GovCon Tycoon.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Play GovCon Tycoon now"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Install"
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  File /r "${SRC}\*.*"
  File "icon\icon.ico"
  CreateShortcut "$DESKTOP\GovCon Tycoon.lnk" "$INSTDIR\GovCon Tycoon.exe" "" "$INSTDIR\icon.ico"
  CreateDirectory "$SMPROGRAMS\GovCon Tycoon"
  CreateShortcut "$SMPROGRAMS\GovCon Tycoon\GovCon Tycoon.lnk" "$INSTDIR\GovCon Tycoon.exe" "" "$INSTDIR\icon.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\GovConTycoon" "DisplayName" "GovCon Tycoon"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\GovConTycoon" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\GovConTycoon" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\GovConTycoon" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\GovConTycoon" "DisplayIcon" "$INSTDIR\GovCon Tycoon.exe"
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\GovCon Tycoon.lnk"
  RMDir /r "$SMPROGRAMS\GovCon Tycoon"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\GovConTycoon"
SectionEnd
