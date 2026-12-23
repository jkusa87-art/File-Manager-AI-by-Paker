; Instalator „File Manager AI by Paker” – NSIS 3, kodowanie UTF-8
Unicode true
ManifestDPIAware true
!define APPNAME "File Manager AI by Paker"
!define EXE "File Manager AI by Paker.exe"
!ifndef VERSION
  !define VERSION "0.9.0"
!endif
!ifndef SRCDIR
  !define SRCDIR "dist\win-unpacked"
!endif
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PakerFileManager"

OutFile "FileManager-Setup-${VERSION}.exe"
InstallDir "$PROGRAMFILES64\File Manager AI by Paker"
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright © 2026 PakerSoft (pakersoft.com) – licencja GPL v3"
VIAddVersionKey "CompanyName" "Paker"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!include "nsDialogs.nsh"
!include "skroty.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "header.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKLM"
!define MUI_LANGDLL_REGISTRY_KEY "Software\Paker\FileManager"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(T_WELCOME)"
!define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)"

!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeAnimShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE WelcomeAnimLeave
!insertmacro MUI_PAGE_WELCOME
Page custom LangPageShow LangPageLeave

; ───── animowany ekran powitalny (4 klatki, kolejność tam i z powrotem) ─────
Var AnimIdx
Var AnimImg
Function WelcomeAnimShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\wa1.bmp" "welcome-1.bmp"
  File "/oname=$PLUGINSDIR\wa2.bmp" "welcome-2.bmp"
  File "/oname=$PLUGINSDIR\wa3.bmp" "welcome-3.bmp"
  File "/oname=$PLUGINSDIR\wa4.bmp" "welcome-4.bmp"
  StrCpy $AnimIdx 0
  StrCpy $AnimImg ""
  ; Play only when Windows allows client-area animation.
  Push $0
  Push $1
  System::Call 'user32::SystemParametersInfoW(i 0x1042, i 0, *i .r0, i 0)i.r1'
  ${If} $1 != 0
  ${AndIf} $0 != 0
    ${NSD_CreateTimer} WelcomeAnimTick 200
  ${EndIf}
  Pop $1
  Pop $0
FunctionEnd
Function WelcomeAnimTick
  Push $0
  IntOp $AnimIdx $AnimIdx + 1
  ${If} $AnimIdx >= 6
    ${NSD_KillTimer} WelcomeAnimTick
    StrCpy $AnimIdx 0
  ${EndIf}
  ${If} $AnimIdx > 3
    IntOp $0 7 - $AnimIdx
  ${Else}
    IntOp $0 $AnimIdx + 1
  ${EndIf}
  ${If} $AnimImg != ""
    ${NSD_FreeImage} $AnimImg
  ${EndIf}
  ${NSD_SetStretchedImage} $mui.WelcomePage.Image "$PLUGINSDIR\wa$0.bmp" $AnimImg
  Pop $0
FunctionEnd
Function WelcomeAnimLeave
  ${NSD_KillTimer} WelcomeAnimTick
FunctionEnd

!insertmacro MUI_PAGE_LICENSE "license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "$(T_FINISH)"
!define MUI_FINISHPAGE_TEXT "$(T_FINISH_TEXT)"
!define MUI_FINISHPAGE_RUN ""
!define MUI_FINISHPAGE_RUN_TEXT "$(T_RUN)"
!define MUI_FINISHPAGE_RUN_FUNCTION RunAsUser
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishImgShow
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!define LP_FULL
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "SimpChinese"
!include "langpage.nsh"
!insertmacro MUI_RESERVEFILE_LANGDLL

LangString APPTITLE ${LANG_POLISH} "Menedżer plików AI by Paker"
LangString T_WELCOME ${LANG_POLISH} "Menedżer plików AI by Paker"
LangString T_WELCOME_TEXT ${LANG_POLISH} "Przeglądaj i kopiuj pliki oraz wyszukuj duplikaty. Za Twoją zgodą aplikacja lokalnie podpowie narzędzia Paker na podstawie rozszerzenia wybranego pliku."
LangString T_FINISH_TEXT ${LANG_POLISH} "Menedżer plików AI by Paker jest zainstalowany."
LangString T_RUN ${LANG_POLISH} "Uruchom Menedżer plików AI by Paker"
LangString M_SHORTCUT ${LANG_POLISH} "Pliki i duplikaty w wybranym folderze"
LangString APPTITLE ${LANG_ENGLISH} "File Manager AI by Paker"
LangString T_WELCOME ${LANG_ENGLISH} "File Manager AI by Paker"
LangString T_WELCOME_TEXT ${LANG_ENGLISH} "Browse and copy files and find duplicates. With your permission, the app suggests Paker tools locally based on the selected file’s extension."
LangString T_FINISH_TEXT ${LANG_ENGLISH} "File Manager AI by Paker is installed."
LangString T_RUN ${LANG_ENGLISH} "Run File Manager AI by Paker"
LangString M_SHORTCUT ${LANG_ENGLISH} "Files and duplicates in a folder you choose"
LangString APPTITLE ${LANG_GERMAN} "Dateimanager AI by Paker"
LangString T_WELCOME ${LANG_GERMAN} "Dateimanager AI by Paker"
LangString T_WELCOME_TEXT ${LANG_GERMAN} "Dateien durchsuchen, kopieren und Duplikate finden. Mit deiner Zustimmung schlägt die App lokal passende Paker-Werkzeuge anhand der Endung der ausgewählten Datei vor."
LangString T_FINISH_TEXT ${LANG_GERMAN} "Dateimanager AI by Paker wurde installiert."
LangString T_RUN ${LANG_GERMAN} "Dateimanager AI by Paker starten"
LangString M_SHORTCUT ${LANG_GERMAN} "Dateien und Duplikate im ausgewählten Ordner"
LangString APPTITLE ${LANG_FRENCH} "Gestionnaire de fichiers AI by Paker"
LangString T_WELCOME ${LANG_FRENCH} "Gestionnaire de fichiers AI by Paker"
LangString T_WELCOME_TEXT ${LANG_FRENCH} "Parcourez et copiez vos fichiers, puis repérez les doublons. Avec votre accord, l’application suggère localement des outils Paker selon l’extension du fichier sélectionné."
LangString T_FINISH_TEXT ${LANG_FRENCH} "Gestionnaire de fichiers AI by Paker est installé."
LangString T_RUN ${LANG_FRENCH} "Lancer Gestionnaire de fichiers AI by Paker"
LangString M_SHORTCUT ${LANG_FRENCH} "Fichiers et doublons dans le dossier choisi"
LangString APPTITLE ${LANG_SPANISH} "Gestor de archivos AI by Paker"
LangString T_WELCOME ${LANG_SPANISH} "Gestor de archivos AI by Paker"
LangString T_WELCOME_TEXT ${LANG_SPANISH} "Explora y copia archivos y busca duplicados. Con tu permiso, la aplicación sugiere herramientas de Paker en el dispositivo según la extensión del archivo seleccionado."
LangString T_FINISH_TEXT ${LANG_SPANISH} "Gestor de archivos AI by Paker está instalado."
LangString T_RUN ${LANG_SPANISH} "Ejecutar Gestor de archivos AI by Paker"
LangString M_SHORTCUT ${LANG_SPANISH} "Archivos y duplicados en la carpeta elegida"
LangString APPTITLE ${LANG_ITALIAN} "Gestore file AI by Paker"
LangString T_WELCOME ${LANG_ITALIAN} "Gestore file AI by Paker"
LangString T_WELCOME_TEXT ${LANG_ITALIAN} "Sfoglia e copia i file e cerca i duplicati. Con il tuo consenso, l’app suggerisce sul dispositivo strumenti Paker in base all’estensione del file selezionato."
LangString T_FINISH_TEXT ${LANG_ITALIAN} "Gestore file AI by Paker è installato."
LangString T_RUN ${LANG_ITALIAN} "Avvia Gestore file AI by Paker"
LangString M_SHORTCUT ${LANG_ITALIAN} "File e duplicati nella cartella scelta"
LangString APPTITLE ${LANG_PORTUGUESEBR} "Gestor de ficheiros AI by Paker"
LangString T_WELCOME ${LANG_PORTUGUESEBR} "Gestor de ficheiros AI by Paker"
LangString T_WELCOME_TEXT ${LANG_PORTUGUESEBR} "Explore e copie ficheiros e encontre duplicados. Com a sua autorização, a aplicação sugere localmente ferramentas Paker com base na extensão do ficheiro selecionado."
LangString T_FINISH_TEXT ${LANG_PORTUGUESEBR} "Gestor de ficheiros AI by Paker foi instalado."
LangString T_RUN ${LANG_PORTUGUESEBR} "Executar Gestor de ficheiros AI by Paker"
LangString M_SHORTCUT ${LANG_PORTUGUESEBR} "Ficheiros e duplicados na pasta escolhida"
LangString APPTITLE ${LANG_DUTCH} "Bestandsbeheer AI by Paker"
LangString T_WELCOME ${LANG_DUTCH} "Bestandsbeheer AI by Paker"
LangString T_WELCOME_TEXT ${LANG_DUTCH} "Blader door bestanden, kopieer ze en zoek duplicaten. Met je toestemming stelt de app op je apparaat Paker-tools voor op basis van de extensie van het geselecteerde bestand."
LangString T_FINISH_TEXT ${LANG_DUTCH} "Bestandsbeheer AI by Paker is geïnstalleerd."
LangString T_RUN ${LANG_DUTCH} "Bestandsbeheer AI by Paker starten"
LangString M_SHORTCUT ${LANG_DUTCH} "Bestanden en duplicaten in de gekozen map"
LangString APPTITLE ${LANG_CZECH} "Správce souborů AI by Paker"
LangString T_WELCOME ${LANG_CZECH} "Správce souborů AI by Paker"
LangString T_WELCOME_TEXT ${LANG_CZECH} "Procházejte a kopírujte soubory a vyhledávejte duplicity. S vaším souhlasem aplikace přímo v zařízení doporučí nástroje Paker podle přípony vybraného souboru."
LangString T_FINISH_TEXT ${LANG_CZECH} "Správce souborů AI by Paker je nainstalován."
LangString T_RUN ${LANG_CZECH} "Spustit Správce souborů AI by Paker"
LangString M_SHORTCUT ${LANG_CZECH} "Soubory a duplicity ve vybrané složce"
LangString APPTITLE ${LANG_SLOVAK} "Správca súborov AI by Paker"
LangString T_WELCOME ${LANG_SLOVAK} "Správca súborov AI by Paker"
LangString T_WELCOME_TEXT ${LANG_SLOVAK} "Prezerajte a kopírujte súbory a vyhľadávajte duplikáty. S vaším súhlasom aplikácia priamo v zariadení odporučí nástroje Paker podľa prípony vybraného súboru."
LangString T_FINISH_TEXT ${LANG_SLOVAK} "Správca súborov AI by Paker je nainštalovaný."
LangString T_RUN ${LANG_SLOVAK} "Spustiť Správca súborov AI by Paker"
LangString M_SHORTCUT ${LANG_SLOVAK} "Súbory a duplikáty vo vybranom priečinku"
LangString APPTITLE ${LANG_UKRAINIAN} "Файловий менеджер AI by Paker"
LangString T_WELCOME ${LANG_UKRAINIAN} "Файловий менеджер AI by Paker"
LangString T_WELCOME_TEXT ${LANG_UKRAINIAN} "Переглядайте й копіюйте файли та шукайте дублікати. За вашою згодою програма на пристрої запропонує інструменти Paker за розширенням вибраного файлу."
LangString T_FINISH_TEXT ${LANG_UKRAINIAN} "Файловий менеджер AI by Paker встановлено."
LangString T_RUN ${LANG_UKRAINIAN} "Запустити Файловий менеджер AI by Paker"
LangString M_SHORTCUT ${LANG_UKRAINIAN} "Файли й дублікати у вибраній папці"
LangString APPTITLE ${LANG_RUSSIAN} "Файловый менеджер AI by Paker"
LangString T_WELCOME ${LANG_RUSSIAN} "Файловый менеджер AI by Paker"
LangString T_WELCOME_TEXT ${LANG_RUSSIAN} "Просматривайте и копируйте файлы, находите дубликаты. С вашего согласия приложение на устройстве предложит инструменты Paker по расширению выбранного файла."
LangString T_FINISH_TEXT ${LANG_RUSSIAN} "Файловый менеджер AI by Paker установлен."
LangString T_RUN ${LANG_RUSSIAN} "Запустить Файловый менеджер AI by Paker"
LangString M_SHORTCUT ${LANG_RUSSIAN} "Файлы и дубликаты в выбранной папке"
LangString APPTITLE ${LANG_TURKISH} "Dosya Yöneticisi AI by Paker"
LangString T_WELCOME ${LANG_TURKISH} "Dosya Yöneticisi AI by Paker"
LangString T_WELCOME_TEXT ${LANG_TURKISH} "Dosyalara göz atın, dosyaları kopyalayın ve yinelenenleri bulun. İzin verirseniz uygulama, seçtiğiniz dosyanın uzantısına göre cihazınızda Paker araçları önerir."
LangString T_FINISH_TEXT ${LANG_TURKISH} "Dosya Yöneticisi AI by Paker yüklendi."
LangString T_RUN ${LANG_TURKISH} "Dosya Yöneticisi AI by Paker uygulamasını çalıştır"
LangString M_SHORTCUT ${LANG_TURKISH} "Seçtiğiniz klasördeki dosyalar ve kopyaları"
LangString APPTITLE ${LANG_SIMPCHINESE} "AI 文件管理器 by Paker"
LangString T_WELCOME ${LANG_SIMPCHINESE} "AI 文件管理器 by Paker"
LangString T_WELCOME_TEXT ${LANG_SIMPCHINESE} "浏览和复制文件，查找重复项。经你同意，应用会在本机根据所选文件的扩展名推荐合适的 Paker 工具。"
LangString T_FINISH_TEXT ${LANG_SIMPCHINESE} "AI 文件管理器 by Paker 已安装。"
LangString T_RUN ${LANG_SIMPCHINESE} "运行 AI 文件管理器 by Paker"
LangString M_SHORTCUT ${LANG_SIMPCHINESE} "查看所选文件夹中的文件和重复项"
Name "$(APPTITLE)"
BrandingText "$(APPTITLE) ${VERSION}"
LangString T_FINISH ${LANG_POLISH} "Gotowe"
LangString T_FINISH ${LANG_ENGLISH} "Done"
LangString M_X64 ${LANG_POLISH} "Ten program wymaga 64-bitowego Windows 10 lub 11."
LangString M_X64 ${LANG_ENGLISH} "This program requires 64-bit Windows 10 or 11."

LangString T_FINISH ${LANG_GERMAN} "Fertig"
LangString M_X64 ${LANG_GERMAN} "Dieses Programm benötigt Windows 10 oder 11 (64 Bit)."
LangString T_FINISH ${LANG_FRENCH} "Terminé"
LangString M_X64 ${LANG_FRENCH} "Ce programme nécessite Windows 10 ou 11 en 64 bits."
LangString T_FINISH ${LANG_SPANISH} "Listo"
LangString M_X64 ${LANG_SPANISH} "Este programa requiere Windows 10 u 11 de 64 bits."
LangString T_FINISH ${LANG_ITALIAN} "Fine"
LangString M_X64 ${LANG_ITALIAN} "Questo programma richiede Windows 10 o 11 a 64 bit."
LangString T_FINISH ${LANG_PORTUGUESEBR} "Concluído"
LangString M_X64 ${LANG_PORTUGUESEBR} "Este programa requer Windows 10 ou 11 de 64 bits."
LangString T_FINISH ${LANG_DUTCH} "Klaar"
LangString M_X64 ${LANG_DUTCH} "Dit programma vereist 64-bits Windows 10 of 11."
LangString T_FINISH ${LANG_CZECH} "Hotovo"
LangString M_X64 ${LANG_CZECH} "Tento program vyžaduje 64bitový Windows 10 nebo 11."
LangString T_FINISH ${LANG_SLOVAK} "Hotovo"
LangString M_X64 ${LANG_SLOVAK} "Tento program vyžaduje 64-bitový Windows 10 alebo 11."
LangString T_FINISH ${LANG_UKRAINIAN} "Готово"
LangString M_X64 ${LANG_UKRAINIAN} "Для програми потрібна 64-бітна Windows 10 або 11."
LangString T_FINISH ${LANG_RUSSIAN} "Готово"
LangString M_X64 ${LANG_RUSSIAN} "Для программы нужна 64-разрядная Windows 10 или 11."
LangString T_FINISH ${LANG_TURKISH} "Bitti"
LangString M_X64 ${LANG_TURKISH} "Bu program 64 bit Windows 10 veya 11 gerektirir."
LangString T_FINISH ${LANG_SIMPCHINESE} "完成"
LangString M_X64 ${LANG_SIMPCHINESE} "本程序需要 64 位 Windows 10 或 11。"

; Uruchomienie programu na koncie użytkownika (bez uprawnień administratora) – przez Eksploratora.
Function RunAsUser
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
FunctionEnd

Var FinImg
Function FinishImgShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\fin.bmp" "welcome.bmp"
  ${NSD_SetStretchedImage} $mui.FinishPage.Image "$PLUGINSDIR\fin.bmp" $FinImg
FunctionEnd

Section "Program" SecMain
  SectionIn RO
  SetShellVarContext all
  ; zamknij działającą wersję (aktualizacja)
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 400
  ; folder instalacji zawsze kończy się na „File Manager AI by Paker” – odinstalowanie nie usunie cudzych plików
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "File Manager AI by Paker"
    StrCpy $INSTDIR "$INSTDIR\File Manager AI by Paker"
  ${EndIf}
  SetOutPath "$INSTDIR"
  ; stary interfejs usuwany, by nie zostały nieużywane pliki po aktualizacji
  Delete "$INSTDIR\Uninstall File Manager AI by Paker.exe"
  Delete "$DESKTOP\File Manager AI by Paker.lnk"
  File /r /x "*.pdb" "${SRCDIR}\*.*"
  File "license.txt"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}" "" "$INSTDIR\${EXE}"
  Delete "$SMPROGRAMS\File Manager AI by Paker.lnk"
  Delete "$SMPROGRAMS\Menedżer plików AI by Paker.lnk"
  Delete "$SMPROGRAMS\Dateimanager AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestionnaire de fichiers AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestor de archivos AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestore file AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestor de ficheiros AI by Paker.lnk"
  Delete "$SMPROGRAMS\Bestandsbeheer AI by Paker.lnk"
  Delete "$SMPROGRAMS\Správce souborů AI by Paker.lnk"
  Delete "$SMPROGRAMS\Správca súborov AI by Paker.lnk"
  Delete "$SMPROGRAMS\Файловий менеджер AI by Paker.lnk"
  Delete "$SMPROGRAMS\Файловый менеджер AI by Paker.lnk"
  Delete "$SMPROGRAMS\Dosya Yöneticisi AI by Paker.lnk"
  Delete "$SMPROGRAMS\AI 文件管理器 by Paker.lnk"
  CreateShortCut "$SMPROGRAMS\$(APPTITLE).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "$(M_SHORTCUT)"

  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "$(APPTITLE)"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Odinstaluj.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

; po cichej aktualizacji z programu (/S /RUN) – uruchom nową wersję na koncie użytkownika
Function .onInstSuccess
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/RUN" $R1
  ${IfNot} ${Errors}
    Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function .onInit
  Call LangParse
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(M_X64)"
    Abort
  ${EndIf}
  SetRegView 64
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
  SetRegView 64
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 300
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}"
  DeleteRegKey HKLM "Software\Paker\FileManager"
  Delete "$SMPROGRAMS\File Manager AI by Paker.lnk"
  Delete "$SMPROGRAMS\Menedżer plików AI by Paker.lnk"
  Delete "$SMPROGRAMS\Dateimanager AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestionnaire de fichiers AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestor de archivos AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestore file AI by Paker.lnk"
  Delete "$SMPROGRAMS\Gestor de ficheiros AI by Paker.lnk"
  Delete "$SMPROGRAMS\Bestandsbeheer AI by Paker.lnk"
  Delete "$SMPROGRAMS\Správce souborů AI by Paker.lnk"
  Delete "$SMPROGRAMS\Správca súborov AI by Paker.lnk"
  Delete "$SMPROGRAMS\Файловий менеджер AI by Paker.lnk"
  Delete "$SMPROGRAMS\Файловый менеджер AI by Paker.lnk"
  Delete "$SMPROGRAMS\Dosya Yöneticisi AI by Paker.lnk"
  Delete "$SMPROGRAMS\AI 文件管理器 by Paker.lnk"
  !insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all
  !include "uninstall-files.nsh"
  Delete "$INSTDIR\Odinstaluj.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "${UNINSTKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
