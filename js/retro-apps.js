/* MNRV retro desktop applications — intentionally dependency-free. */
(function() {
  'use strict';

  var ICONS = 'assets/icons/';
  var DIALUP_ICONS = 'dialup_connection/iconen/';
  var DIALUP_AUDIO = 'dialup_connection/modemdialup.mp3';
  var STORAGE = {
    note: 'mnrv95.notepad',
    display: 'mnrv95.display',
    recycle: 'mnrv95.recycle',
    deleted: 'mnrv95.deleted',
    dialup: 'mnrv95.dialup',
    dialupPrefs: 'mnrv95.dialup.prefs'
  };
  var projectFiles = [
    { name: 'MNRV_LEESMIJ.TXT', icon: 'w98_NotepadFile_32x32_4.png', type: 'Tekstdocument', size: '2 kB' },
    { name: 'oude-campagne.BMP', icon: 'w98_Paint_32x32_4.png', type: 'Bitmapafbeelding', size: '48 kB' },
    { name: 'robot-concept.ICO', icon: 'w98_SettingsGear_32x32_4.png', type: 'Pictogram', size: '12 kB' }
  ];
  var recycledFiles = readJson(STORAGE.recycle, []);
  var deletedFiles = readJson(STORAGE.deleted, []);

  function readJson(key, fallback) {
    try {
      var value = window.localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {}
  }

  function windowButtons(mode) {
    var controls = '';
    if (mode === 'help-close') {
      controls += '<button class="win-titlebar-btn help-btn" type="button" aria-label="Contextuele Help" title="Contextuele Help" aria-expanded="false">?</button>';
    } else if (mode !== 'close-only') {
      controls += '<button class="win-titlebar-btn min-btn" type="button" aria-label="Minimaliseren" title="Minimaliseren">_</button>' +
        '<button class="win-titlebar-btn max-btn" type="button" aria-label="Maximaliseren" title="Maximaliseren">&#9633;</button>';
    }
    controls += '<button class="win-titlebar-btn close-btn" type="button" aria-label="Sluiten" title="Sluiten">X</button>';
    return '<div class="win-titlebar-buttons">' + controls + '</div>';
  }

  function iconSrc(icon) {
    return icon.indexOf('/') !== -1 ? icon : ICONS + icon;
  }

  function titlebar(title, icon, controls) {
    return '<div class="win-titlebar">' +
      (icon ? '<img class="win-titlebar-icon" src="' + iconSrc(icon) + '" alt="" draggable="false">' : '') +
      '<span class="win-titlebar-title">' + title + '</span>' + windowButtons(controls) + '</div>';
  }

  function desktopIcon(label, target, icon, id) {
    return '<div class="desktop-icon retro-app-icon" tabindex="0" role="button" data-window="' + target + '"' +
      (id ? ' id="' + id + '"' : '') + '>' +
      '<img class="icon-img" src="' + iconSrc(icon) + '" alt="" draggable="false">' +
      '<span class="icon-label">' + label + '</span></div>';
  }

  function injectDesktopIcons() {
    var container = document.querySelector('.desktop-icons');
    if (!container || document.getElementById('retro-computer-icon')) return;
    container.insertAdjacentHTML('afterbegin',
      desktopIcon('Deze computer', 'computer-window', 'img/icons/computer_explorer-4.png', 'retro-computer-icon') +
      desktopIcon('Configuratie<br>scherm', 'control-panel-window', 'w98_DirectoryControlPanel_32x32_4.png', 'retro-control-icon') +
      desktopIcon('Prullenbak', 'recycle-window', 'w98_RecycleBinEmpty_32x32_4.png', 'recycle-desktop-icon') +
      desktopIcon('Kladblok', 'notepad-window', 'w98_Notepad_32x32_4.png', 'retro-notepad-icon') +
      desktopIcon('Paint', 'paint-window', 'w98_Paint_32x32_4.png', 'retro-paint-icon') +
      desktopIcon('Inbel<br>verbinding', 'dialup-window', DIALUP_ICONS + 'modem_32.png', 'retro-dialup-icon')
    );
  }

  function injectStartMenuItems() {
    var items = document.querySelector('.start-menu-items');
    var shutdown = document.getElementById('start-shutdown');
    if (!items || !shutdown || document.getElementById('start-run')) return;
    var separator = shutdown.previousElementSibling;
    separator.insertAdjacentHTML('beforebegin',
      '<div class="start-menu-item" data-open-window="computer-window" tabindex="0">' +
        '<img src="img/icons/computer_explorer-4.png" alt=""><span>Deze computer</span></div>' +
      '<div class="start-menu-item" data-open-window="control-panel-window" tabindex="0">' +
        '<img src="' + ICONS + 'w98_DirectoryControlPanel_16x16_4.png" alt=""><span>Configuratiescherm</span></div>' +
      '<div class="start-menu-item" id="start-run" data-open-window="run-window" tabindex="0">' +
        '<img src="' + ICONS + 'w98_MsDos_16x16_4.png" alt=""><span>Uitvoeren...</span></div>'
    );
  }

  function injectWindows() {
    var desktop = document.querySelector('.desktop');
    if (!desktop || document.getElementById('computer-window')) return;
    desktop.insertAdjacentHTML('beforeend', `
      <section id="computer-window" class="win-window hidden retro-app-window computer-window" aria-label="Deze computer">
        ${titlebar('Deze computer', 'img/icons/computer_explorer-4.png')}
        <div class="win-menubar retro-real-menu" role="menubar">
          <button type="button">Bestand</button><button type="button">Bewerken</button><button type="button">Beeld</button><button type="button">Help</button>
        </div>
        <div class="retro-explorer-toolbar">
          <button class="win-btn btn-sm" type="button" id="explorer-up" disabled>Omhoog</button>
          <label for="explorer-address">Adres:</label><input id="explorer-address" class="win-input" readonly value="Deze computer">
        </div>
        <div class="win-body retro-explorer-body">
          <div class="retro-explorer-grid" id="explorer-grid" aria-live="polite"></div>
        </div>
        <div class="win-statusbar"><span class="win-statusbar-section" id="explorer-status">6 object(en)</span><span class="win-statusbar-section">Deze computer</span></div>
      </section>

      <section id="control-panel-window" class="win-window hidden retro-app-window control-panel-window" aria-label="Configuratiescherm">
        ${titlebar('Configuratiescherm', 'w98_DirectoryControlPanel_16x16_4.png')}
        <div class="win-menubar retro-real-menu" role="menubar"><button type="button">Bestand</button><button type="button">Bewerken</button><button type="button">Beeld</button><button type="button">Help</button></div>
        <div class="win-body control-panel-body">
          <div class="control-icon-list" aria-label="Onderdelen van Configuratiescherm">
            <button class="control-icon selected" type="button"><img src="${ICONS}w98_display_properties.ico" alt=""><span>Beeldscherm</span></button>
            <button class="control-icon" type="button" disabled><img src="${ICONS}w98_SettingsGear_32x32_4.png" alt=""><span>Systeem</span></button>
            <button class="control-icon" type="button" disabled><img src="${ICONS}w98_Network_32x32_4.png" alt=""><span>Netwerk</span></button>
          </div>
          <form id="display-properties" class="display-properties">
            <h2>Eigenschappen voor Beeldscherm</h2>
            <div class="display-preview"><div id="display-preview-screen"><span>MNRV 95</span></div></div>
            <div class="property-tabs" role="tablist" aria-label="Beeldscherminstellingen">
              <button type="button" class="active">Achtergrond</button><button type="button">Vormgeving</button><button type="button">Instellingen</button>
            </div>
            <div class="display-fields">
              <label>Bureaubladkleur
                <select id="desktop-color" class="win-input">
                  <option value="#008080">Windows-teal</option><option value="#000080">Marineblauw</option><option value="#35654d">Bosgroen</option><option value="#6b3d66">Pruim</option>
                </select>
              </label>
              <label>Patroon
                <select id="desktop-pattern" class="win-input"><option value="none">Geen</option><option value="dots">Puntjes</option><option value="checker">Dambord</option></select>
              </label>
              <label>Kleurenschema
                <select id="window-scheme" class="win-input"><option value="classic">Windows-standaard</option><option value="plum">Pruim</option><option value="forest">Bosgroen</option></select>
              </label>
              <label>Schermgebied (simulatie)
                <select id="desktop-resolution" class="win-input"><option value="640">640 bij 480 pixels</option><option value="800" selected>800 bij 600 pixels</option><option value="1024">1024 bij 768 pixels</option></select>
              </label>
            </div>
            <div class="retro-dialog-actions"><button class="win-btn" type="submit">OK</button><button class="win-btn" type="button" id="display-apply">Toepassen</button><button class="win-btn" type="button" id="display-reset">Standaard</button></div>
          </form>
        </div>
        <div class="win-statusbar"><span class="win-statusbar-section">Dubbelklik op een pictogram om instellingen te wijzigen.</span></div>
      </section>

      <section id="recycle-window" class="win-window hidden retro-app-window recycle-window" aria-label="Prullenbak">
        ${titlebar('Prullenbak', 'w98_RecycleBinEmpty_16x16_4.png')}
        <div class="win-menubar retro-real-menu" role="menubar"><button type="button">Bestand</button><button type="button">Bewerken</button><button type="button">Beeld</button><button type="button">Help</button></div>
        <div class="recycle-toolbar"><button class="win-btn btn-sm" id="recycle-restore" type="button">Terugzetten</button><button class="win-btn btn-sm" id="recycle-empty" type="button">Prullenbak leegmaken</button></div>
        <div class="win-body recycle-drop-zone" id="recycle-drop-zone"><div id="recycle-list" class="recycle-list" role="listbox" aria-label="Verwijderde bestanden"></div></div>
        <div class="win-statusbar"><span class="win-statusbar-section" id="recycle-status">De Prullenbak is leeg.</span></div>
      </section>

      <section id="notepad-window" class="win-window hidden retro-app-window notepad-window" aria-label="Kladblok">
        ${titlebar('Naamloos - Kladblok', 'w98_Notepad_16x16_4.png')}
        <div class="win-menubar retro-real-menu" role="menubar">
          <button id="notepad-new" type="button"><u>B</u>estand</button><button type="button"><u>B</u>ewerken</button><button type="button"><u>Z</u>oeken</button><button type="button"><u>H</u>elp</button>
        </div>
        <div class="win-body notepad-body"><label class="sr-only" for="notepad-text">Notitie</label><textarea id="notepad-text" spellcheck="false">Welkom bij MNRV 95.\n\nSchrijf hier je ideeën. Ze worden alleen lokaal in deze browser bewaard.</textarea></div>
        <div class="notepad-footer"><span id="notepad-status">Gereed</span><button class="win-btn btn-sm" id="notepad-save" type="button">Opslaan</button></div>
      </section>

      <section id="paint-window" class="win-window hidden retro-app-window paint-window" aria-label="Paint">
        ${titlebar('Naamloos - Paint', 'w98_Paint_16x16_4.png')}
        <div class="win-menubar retro-real-menu" role="menubar"><button type="button">Bestand</button><button type="button">Bewerken</button><button type="button">Beeld</button><button type="button">Afbeelding</button><button type="button">Help</button></div>
        <div class="paint-toolbar" aria-label="Tekengereedschap">
          <button class="win-btn paint-tool active" type="button" data-paint-tool="brush" aria-pressed="true">Potlood</button>
          <button class="win-btn paint-tool" type="button" data-paint-tool="eraser" aria-pressed="false">Gum</button>
          <label>Dikte <select id="paint-size" class="win-input"><option>2</option><option selected>5</option><option>10</option><option>18</option></select></label>
          <label>Kleur <input id="paint-color" type="color" value="#000000"></label>
          <button class="win-btn" id="paint-clear" type="button">Wissen</button><button class="win-btn" id="paint-download" type="button">Opslaan als PNG</button>
        </div>
        <div class="win-body paint-body"><canvas id="paint-canvas" width="900" height="500" aria-label="Paint-tekenvel"></canvas></div>
        <div class="win-statusbar"><span class="win-statusbar-section" id="paint-status">Sleep over het tekenvel om te tekenen.</span><span class="win-statusbar-section">900 x 500</span></div>
      </section>

      <section id="dialup-window" class="win-window hidden retro-app-window dialup-window" data-screen="connect" aria-label="Inbelverbinding" data-context-help="Vul uw gebruikersnaam, wachtwoord en telefoonnummer in en klik op Verbinden om in te bellen op Internet.">
        <div class="win-titlebar">
          <img class="win-titlebar-icon" src="${DIALUP_ICONS}verbinding_16.png" alt="" draggable="false">
          <span class="win-titlebar-title" id="dialup-title-text">Verbinding maken</span>
          ${windowButtons('help-close')}
        </div>
        <div class="win-body dialup-body">
          <form id="dialup-screen-connect" class="dialup-pane" autocomplete="off">
            <div class="dialup-header-row">
              <img src="${DIALUP_ICONS}verbinding_32.png" alt="" width="32" height="32" draggable="false">
              <div class="dialup-header-copy">
                <strong>Internet</strong>
                <span>Inbelverbinding (56K V.90)</span>
              </div>
            </div>
            <hr class="dialup-rule">
            <div class="dialup-field">
              <label for="dialup-user"><u>G</u>ebruikersnaam:</label>
              <input id="dialup-user" class="win-input" type="text" value="bezoeker@mnrv.nl">
            </div>
            <div class="dialup-field">
              <label for="dialup-password"><u>W</u>achtwoord:</label>
              <input id="dialup-password" class="win-input" type="password" value="mnrv1995">
            </div>
            <div class="dialup-field dialup-field-check">
              <span></span>
              <label class="dialup-checkbox-row"><input id="dialup-save-pass" type="checkbox" checked> <span>Wachtwoord <u>o</u>pslaan</span></label>
            </div>
            <hr class="dialup-rule">
            <div class="dialup-field">
              <label for="dialup-phone"><u>T</u>elefoonnummer:</label>
              <input id="dialup-phone" class="win-input" type="tel" value="06760-12321">
            </div>
            <div class="dialup-field">
              <label for="dialup-location"><u>K</u>iezen vanaf:</label>
              <select id="dialup-location" class="win-input dialup-select">
                <option value="Standaardlocatie">Standaardlocatie</option>
                <option value="Thuis (Amsterdam)">Thuis (Amsterdam)</option>
                <option value="Kantoor (Rotterdam)">Kantoor (Rotterdam)</option>
              </select>
            </div>
            <hr class="dialup-rule">
            <div class="dialup-btn-row">
              <button class="win-btn win-btn-default" id="dialup-connect" type="submit"><u>V</u>erbinden</button>
              <button class="win-btn close-dialog-button" id="dialup-connect-cancel" type="button">Annuleren</button>
            </div>
          </form>

          <audio id="dialup-audio" preload="auto" src="${DIALUP_AUDIO}"></audio>
          <div id="dialup-screen-dialing" class="dialup-pane" hidden>
            <div class="dialup-dialing-top">
              <img class="dialup-dialing-icon" src="${DIALUP_ICONS}kiezen_32.png" alt="" width="32" height="32" draggable="false">
              <div class="dialup-dialing-copy">
                <p class="dialup-status-line" id="dialup-status" role="status" aria-live="polite">Modem wordt geïnitialiseerd...</p>
                <div class="dialup-progress" id="dialup-progress-track" role="progressbar" aria-label="Voortgang inbelverbinding" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="dialup-progress-bar"></span></div>
                <div class="dialup-modem-leds" aria-label="Modemstatuslampjes">
                  <span class="dialup-led" data-led="oh" title="Off-Hook (telefoonlijn open)">OH</span>
                  <span class="dialup-led" data-led="tx" title="Verzenden">TX</span>
                  <span class="dialup-led" data-led="rx" title="Ontvangen">RX</span>
                  <span class="dialup-led" data-led="cd" title="Carrier Detect">CD</span>
                </div>
              </div>
              <div class="dialup-dialing-actions">
                <button class="win-btn" id="dialup-cancel-dial" type="button">Annuleren</button>
              </div>
            </div>
          </div>

          <div id="dialup-screen-established" class="dialup-pane" hidden>
            <p class="dialup-established-lead"><strong>U bent verbonden met Internet.</strong></p>
            <div class="dialup-established-info">
              <p>Als u de status van de verbinding wilt controleren of de verbinding wilt verbreken, dubbelklikt u op het pictogram voor Inbelverbinding op de taakbalk.</p>
              <div class="dialup-minitray" aria-hidden="true">
                <img id="dialup-minitray-icon" src="${DIALUP_ICONS}tray_rust.png" alt="" width="16" height="16" draggable="false">
                <span id="dialup-minitray-clock">12:00</span>
              </div>
            </div>
            <label class="dialup-checkbox-row dialup-dont-show-row"><input id="dialup-dont-show" type="checkbox"> <span>Dit venster niet meer weergeven</span></label>
            <div class="dialup-btn-row">
              <button class="win-btn win-btn-default" id="dialup-established-close" type="button">Sluiten</button>
              <button class="win-btn" id="dialup-more-info" type="button">Meer informatie...</button>
            </div>
          </div>

          <div id="dialup-screen-status" class="dialup-pane" hidden>
            <div class="dialup-status-layout">
              <div class="dialup-status-visual" aria-hidden="true">
                <img src="${DIALUP_ICONS}verbinding_32.png" alt="" width="32" height="32" draggable="false">
                <img class="dialup-status-mini-icon" id="dialup-status-mini-icon" src="${DIALUP_ICONS}tray_rust.png" alt="" width="16" height="16" draggable="false">
              </div>
              <dl class="dialup-stats">
                <dt>Verbonden met:</dt><dd id="dialup-speed">56.600 bps</dd>
                <dt>Duur:</dt><dd id="dialup-duration">000:00:00</dd>
                <dt>Bytes ontvangen:</dt><dd id="dialup-rx">0</dd>
                <dt>Bytes verzonden:</dt><dd id="dialup-tx">0</dd>
              </dl>
              <div class="dialup-status-buttons">
                <button class="win-btn win-btn-default" id="dialup-status-ok" type="button">OK</button>
                <button class="win-btn" id="dialup-disconnect" type="button">Verbreken</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="run-window" class="win-window win-dialog hidden run-window" data-no-taskbar="true" aria-label="Uitvoeren" data-context-help="Typ de naam van een programma, map of document dat u wilt openen.">
        ${titlebar('Uitvoeren', '', 'help-close')}
        <form id="run-form" class="run-dialog-body">
          <img src="${ICONS}w98_MsDos_32x32_4.png" alt="">
          <p>Typ de naam van een programma, map, document of Internet-bron. Windows zal het programma voor u openen.</p>
          <label>Openen:<input id="run-command" class="win-input" autocomplete="off" value=""></label>
          <p class="run-hint">Probeer: notepad, mspaint, calc, command, winver of mnrv</p>
          <p id="run-status" role="status"></p>
          <div class="retro-dialog-actions"><button class="win-btn win-btn-default" type="submit">OK</button><button class="win-btn close-dialog-button" type="button">Annuleren</button></div>
        </form>
      </section>

      <section id="calculator-window" class="win-window hidden retro-app-window calculator-window" aria-label="Rekenmachine">
        ${titlebar('Rekenmachine', 'w98_Calculator_16x16_4.png')}
        <div class="win-menubar retro-real-menu"><button type="button">Bewerken</button><button type="button">Beeld</button><button type="button">Help</button></div>
        <div class="calculator-body"><output id="calculator-display">0</output><div id="calculator-keys" class="calculator-keys"></div></div>
      </section>

      <section id="command-window" class="win-window hidden retro-app-window command-window" aria-label="MS-DOS-prompt">
        ${titlebar('MS-DOS-prompt', 'w98_MsDos_16x16_4.png')}
        <div class="command-screen" id="command-screen" tabindex="0"><p>Microsoft(R) Windows 95</p><p>(C)Copyright Microsoft Corp 1981-1995.</p><p>&nbsp;</p><p>C:\\MNRV&gt; <span class="command-caret">_</span></p></div>
      </section>

      <section id="winver-window" class="win-window win-dialog hidden winver-window" data-no-taskbar="true" aria-label="Info over MNRV 95">
        ${titlebar('Info over MNRV 95', '', 'close-only')}
        <div class="winver-body"><img src="assets/img/MNRV_logos/seasonal/christmas_logo-transparent.webp" alt="MNRV"><div><h2>Microsoft MNRV 95</h2><p>Versie 4.00.950 MNRV</p><p>Deze retro-omgeving is geregistreerd op naam van:</p><p><strong>Bezoeker van MNRV</strong></p><p>64.0 MB RAM</p></div></div>
        <div class="retro-dialog-actions"><button class="win-btn win-btn-default close-dialog-button" type="button">OK</button></div>
      </section>

      <section id="recycle-confirm-dialog" class="win-window win-dialog hidden recycle-confirm-dialog" data-no-taskbar="true" aria-label="Verwijderen bevestigen">
        ${titlebar('Verwijderen bevestigen', '', 'close-only')}
        <div class="confirm-body"><span class="confirm-icon">!</span><p>Weet u zeker dat u deze items permanent wilt verwijderen?</p></div>
        <div class="retro-dialog-actions"><button class="win-btn win-btn-default" id="recycle-confirm-yes" type="button">Ja</button><button class="win-btn close-dialog-button" type="button">Nee</button></div>
      </section>
    `);
  }

  function showWindow(id) {
    if (window.MNRV && typeof window.MNRV.showWindow === 'function') {
      window.MNRV.showWindow(id);
      return;
    }
    var win = document.getElementById(id);
    if (win) win.classList.remove('hidden');
  }

  function closeWindow(win) {
    if (!win) return;
    if (window.MNRV && typeof window.MNRV.hideWindow === 'function') window.MNRV.hideWindow(win.id);
    else win.classList.add('hidden');
  }

  function initStartMenuApps() {
    document.querySelectorAll('[data-open-window]').forEach(function(item) {
      function open() {
        showWindow(item.getAttribute('data-open-window'));
        if (window.MNRV) window.MNRV.closeStartMenu();
      }
      item.addEventListener('click', open);
      item.addEventListener('keydown', function(event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      });
    });
    document.querySelectorAll('.close-dialog-button').forEach(function(button) {
      button.addEventListener('click', function() { closeWindow(button.closest('.win-window')); });
    });
  }

  function activeProjectFiles() {
    return projectFiles.filter(function(file) {
      return recycledFiles.indexOf(file.name) === -1 && deletedFiles.indexOf(file.name) === -1;
    });
  }

  function explorerItem(item) {
    var button = document.createElement('button');
    button.className = 'retro-explorer-item';
    button.type = 'button';
    button.dataset.path = item.path || '';
    button.dataset.kind = item.kind || 'file';
    if (item.file) {
      button.draggable = true;
      button.dataset.file = item.name;
      button.addEventListener('dragstart', function(event) {
        event.dataTransfer.setData('text/mnrv-file', item.name);
        event.dataTransfer.effectAllowed = 'move';
      });
    }
    button.innerHTML = '<img src="' + ICONS + item.icon + '" alt=""><span>' + item.name + '</span>' +
      (item.meta ? '<small>' + item.meta + '</small>' : '');
    return button;
  }

  function initExplorer() {
    var grid = document.getElementById('explorer-grid');
    var address = document.getElementById('explorer-address');
    var status = document.getElementById('explorer-status');
    var up = document.getElementById('explorer-up');
    if (!grid) return;
    var currentPath = 'computer';

    function render(path) {
      currentPath = path;
      grid.replaceChildren();
      var items;
      if (path === 'projects') {
        items = activeProjectFiles().map(function(file) {
          return { name: file.name, icon: file.icon, meta: file.type + ' · ' + file.size, kind: 'file', file: true };
        });
        address.value = 'C:\\Mijn documenten\\MNRV Projects';
        up.disabled = false;
      } else {
        items = [
          { name: '3½-inch diskette (A:)', icon: 'w98_FloppyDrive_32x32_4.png', meta: 'Verwisselbaar medium' },
          { name: 'Lokale schijf (C:)', icon: 'w98_HardDiskDrive_32x32_4.png', meta: '1,44 GB beschikbaar' },
          { name: 'MNRV CD-ROM (D:)', icon: 'w98_CdDrive_32x32_4.png', meta: 'Compact disc' },
          { name: 'Mijn documenten', icon: 'Folder_32x32_4.png', meta: 'Bestandsmap' },
          { name: 'Program Files', icon: 'FolderExe_32x32_4.png', meta: 'Bestandsmap' },
          { name: 'MNRV Projects', icon: 'FolderOpen_32x32_4.png', meta: 'Bestandsmap', kind: 'folder', path: 'projects' }
        ];
        address.value = 'Deze computer';
        up.disabled = true;
      }
      items.forEach(function(item) { grid.appendChild(explorerItem(item)); });
      status.textContent = items.length + ' object(en)';
    }

    grid.addEventListener('dblclick', function(event) {
      var item = event.target.closest('.retro-explorer-item');
      if (!item) return;
      if (item.dataset.path) render(item.dataset.path);
    });
    up.addEventListener('click', function() { render('computer'); });
    render(currentPath);
    window.addEventListener('mnrv-recycle-change', function() { render(currentPath); });
  }

  function applyDisplay(settings) {
    var desktop = document.querySelector('.desktop');
    if (!desktop) return;
    desktop.style.backgroundColor = settings.color;
    if (settings.pattern === 'dots') {
      desktop.style.backgroundImage = 'radial-gradient(rgba(255,255,255,.22) 1px, transparent 1px)';
      desktop.style.backgroundSize = '4px 4px';
    } else if (settings.pattern === 'checker') {
      desktop.style.backgroundImage = 'linear-gradient(45deg, rgba(0,0,0,.12) 25%, transparent 25%, transparent 75%, rgba(0,0,0,.12) 75%), linear-gradient(45deg, rgba(0,0,0,.12) 25%, transparent 25%, transparent 75%, rgba(0,0,0,.12) 75%)';
      desktop.style.backgroundSize = '8px 8px';
      desktop.style.backgroundPosition = '0 0, 4px 4px';
    } else {
      desktop.style.backgroundImage = 'none';
    }
    var schemes = {
      classic: ['#000080', '#000080'],
      plum: ['#4b174b', '#4b174b'],
      forest: ['#174b2c', '#174b2c']
    };
    var scheme = schemes[settings.scheme] || schemes.classic;
    document.documentElement.style.setProperty('--win-titlebar', scheme[0]);
    document.documentElement.style.setProperty('--win-selection-bg', scheme[1]);
    desktop.dataset.resolution = settings.resolution;
    var preview = document.getElementById('display-preview-screen');
    if (preview) {
      preview.style.backgroundColor = settings.color;
      preview.textContent = settings.resolution + ' × ' + (settings.resolution === '640' ? '480' : settings.resolution === '1024' ? '768' : '600');
    }
  }

  function initDisplayProperties() {
    var form = document.getElementById('display-properties');
    if (!form) return;
    var defaults = { color: '#008080', pattern: 'none', scheme: 'classic', resolution: '800' };
    var saved = readJson(STORAGE.display, defaults);
    var color = document.getElementById('desktop-color');
    var pattern = document.getElementById('desktop-pattern');
    var scheme = document.getElementById('window-scheme');
    var resolution = document.getElementById('desktop-resolution');

    function setFields(settings) {
      color.value = settings.color;
      pattern.value = settings.pattern;
      scheme.value = settings.scheme;
      resolution.value = settings.resolution;
    }
    function collect() {
      return { color: color.value, pattern: pattern.value, scheme: scheme.value, resolution: resolution.value };
    }
    function saveAndApply(closeAfter) {
      var settings = collect();
      writeJson(STORAGE.display, settings);
      applyDisplay(settings);
      if (closeAfter) closeWindow(document.getElementById('control-panel-window'));
    }
    form.addEventListener('submit', function(event) { event.preventDefault(); saveAndApply(true); });
    document.getElementById('display-apply').addEventListener('click', function() { saveAndApply(false); });
    document.getElementById('display-reset').addEventListener('click', function() { setFields(defaults); applyDisplay(defaults); });
    [color, pattern, scheme, resolution].forEach(function(field) {
      field.addEventListener('change', function() { applyDisplay(collect()); });
    });
    setFields(saved);
    applyDisplay(saved);
  }

  function initRecycleBin() {
    var list = document.getElementById('recycle-list');
    var zone = document.getElementById('recycle-drop-zone');
    var desktopIconEl = document.getElementById('recycle-desktop-icon');
    var status = document.getElementById('recycle-status');
    if (!list || !zone || !desktopIconEl) return;
    var selected = '';

    function render() {
      list.replaceChildren();
      recycledFiles.forEach(function(name) {
        var source = projectFiles.find(function(file) { return file.name === name; });
        if (!source) return;
        var item = explorerItem({ name: source.name, icon: source.icon, meta: source.type + ' · ' + source.size });
        item.dataset.file = source.name;
        item.setAttribute('role', 'option');
        item.addEventListener('click', function() {
          list.querySelectorAll('.selected').forEach(function(other) { other.classList.remove('selected'); });
          item.classList.add('selected');
          selected = source.name;
        });
        list.appendChild(item);
      });
      var full = recycledFiles.length > 0;
      var image = desktopIconEl.querySelector('img');
      image.src = ICONS + (full ? 'w98_RecycleBinFull_32x32_4.png' : 'w98_RecycleBinEmpty_32x32_4.png');
      var titleIcon = document.querySelector('#recycle-window .win-titlebar-icon');
      if (titleIcon) titleIcon.src = ICONS + (full ? 'w98_RecycleBinFull_16x16_4.png' : 'w98_RecycleBinEmpty_16x16_4.png');
      status.textContent = full ? recycledFiles.length + ' object(en)' : 'De Prullenbak is leeg.';
      writeJson(STORAGE.recycle, recycledFiles);
      window.dispatchEvent(new CustomEvent('mnrv-recycle-change'));
    }

    function recycle(name) {
      if (!name || recycledFiles.indexOf(name) !== -1 || deletedFiles.indexOf(name) !== -1) return;
      recycledFiles.push(name);
      selected = name;
      render();
    }

    [zone, desktopIconEl].forEach(function(target) {
      target.addEventListener('dragover', function(event) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; target.classList.add('drop-ready'); });
      target.addEventListener('dragleave', function() { target.classList.remove('drop-ready'); });
      target.addEventListener('drop', function(event) {
        event.preventDefault();
        target.classList.remove('drop-ready');
        recycle(event.dataTransfer.getData('text/mnrv-file'));
      });
    });

    document.getElementById('recycle-restore').addEventListener('click', function() {
      if (!selected && recycledFiles.length) selected = recycledFiles[0];
      recycledFiles = recycledFiles.filter(function(name) { return name !== selected; });
      selected = '';
      render();
    });
    document.getElementById('recycle-empty').addEventListener('click', function() {
      if (!recycledFiles.length) return;
      showWindow('recycle-confirm-dialog');
    });
    document.getElementById('recycle-confirm-yes').addEventListener('click', function() {
      deletedFiles = deletedFiles.concat(recycledFiles.filter(function(name) { return deletedFiles.indexOf(name) === -1; }));
      recycledFiles = [];
      writeJson(STORAGE.deleted, deletedFiles);
      closeWindow(document.getElementById('recycle-confirm-dialog'));
      render();
    });
    render();
  }

  function initNotepad() {
    var textarea = document.getElementById('notepad-text');
    var save = document.getElementById('notepad-save');
    var status = document.getElementById('notepad-status');
    if (!textarea) return;
    try {
      var saved = window.localStorage.getItem(STORAGE.note);
      if (saved !== null) textarea.value = saved;
    } catch (error) {}
    function saveNote() {
      try { window.localStorage.setItem(STORAGE.note, textarea.value); } catch (error) {}
      status.textContent = 'Lokaal opgeslagen om ' + new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    }
    save.addEventListener('click', saveNote);
    textarea.addEventListener('input', function() { status.textContent = 'Gewijzigd'; });
    document.getElementById('notepad-new').addEventListener('dblclick', function() {
      textarea.value = '';
      status.textContent = 'Nieuw document';
    });
  }

  function initPaint() {
    var canvas = document.getElementById('paint-canvas');
    if (!canvas) return;
    var context = canvas.getContext('2d', { alpha: false });
    var drawing = false;
    var tool = 'brush';
    var last = null;
    var color = document.getElementById('paint-color');
    var size = document.getElementById('paint-size');
    var status = document.getElementById('paint-status');

    function clearCanvas() {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      status.textContent = 'Nieuw leeg tekenvel.';
    }
    function point(event) {
      var rect = canvas.getBoundingClientRect();
      return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
    }
    function draw(event) {
      if (!drawing) return;
      var next = point(event);
      context.strokeStyle = tool === 'eraser' ? '#fff' : color.value;
      context.lineWidth = Number(size.value);
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.beginPath();
      context.moveTo(last.x, last.y);
      context.lineTo(next.x, next.y);
      context.stroke();
      last = next;
    }
    canvas.addEventListener('pointerdown', function(event) { drawing = true; last = point(event); canvas.setPointerCapture(event.pointerId); });
    canvas.addEventListener('pointermove', draw);
    canvas.addEventListener('pointerup', function() { drawing = false; last = null; });
    canvas.addEventListener('pointercancel', function() { drawing = false; last = null; });
    document.querySelectorAll('.paint-tool').forEach(function(button) {
      button.addEventListener('click', function() {
        tool = button.dataset.paintTool;
        document.querySelectorAll('.paint-tool').forEach(function(other) {
          var active = other === button;
          other.classList.toggle('active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        status.textContent = tool === 'eraser' ? 'Gum geselecteerd.' : 'Potlood geselecteerd.';
      });
    });
    document.getElementById('paint-clear').addEventListener('click', clearCanvas);
    document.getElementById('paint-download').addEventListener('click', function() {
      var link = document.createElement('a');
      link.download = 'MNRV-Paint.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      status.textContent = 'MNRV-Paint.png is opgeslagen.';
    });
    clearCanvas();
  }

  function playModemSound() {
    var AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return { stop: function() {} };
    var audio = new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(function() {});
    var now = audio.currentTime;
    var closed = false;
    var notes = [425, 425, 697, 941, 770, 852, 697, 1209, 2100, 1450, 2400, 1200, 1800, 980, 2250, 1600];
    notes.forEach(function(frequency, index) {
      var oscillator = audio.createOscillator();
      var gain = audio.createGain();
      oscillator.type = index > 7 ? 'sawtooth' : 'sine';
      oscillator.frequency.value = frequency;
      var t = now + index * 0.22;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
      gain.gain.linearRampToValueAtTime(0, t + 0.2);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(t);
      oscillator.stop(t + 0.21);
    });
    var timer = window.setTimeout(function() {
      if (!closed) {
        closed = true;
        audio.close().catch(function() {});
      }
    }, notes.length * 220 + 300);
    return {
      stop: function() {
        window.clearTimeout(timer);
        if (!closed) {
          closed = true;
          audio.close().catch(function() {});
        }
      }
    };
  }

  function createModemAudioPlayer(audioEl) {
    var audio = audioEl || null;
    var fallback = null;
    var fadeTimer = null;
    var audioCtx = null;
    var gainNode = null;
    var boosted = false;
    var BASE_GAIN = 2.6;

    function clearFade() {
      if (fadeTimer) {
        window.clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }

    function ensureAudioBoost() {
      if (boosted || !audio) return;
      var AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      try {
        audioCtx = new AudioContext();
        var source = audioCtx.createMediaElementSource(audio);
        gainNode = audioCtx.createGain();
        gainNode.gain.value = BASE_GAIN;
        var compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.12;
        source.connect(gainNode);
        gainNode.connect(compressor);
        compressor.connect(audioCtx.destination);
        boosted = true;
      } catch (error) {
        audioCtx = null;
        gainNode = null;
      }
    }

    function stop() {
      clearFade();
      if (fallback) {
        fallback.stop();
        fallback = null;
      }
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
        } catch (error) {}
      }
      if (gainNode && audioCtx) {
        try {
          gainNode.gain.setValueAtTime(BASE_GAIN, audioCtx.currentTime);
        } catch (error) {}
      }
    }

    function fadeOut() {
      clearFade();
      if (fallback) {
        fallback.stop();
        fallback = null;
      }
      if (!audio || audio.paused) return;
      if (gainNode && audioCtx) {
        try {
          gainNode.gain.setValueAtTime(gainNode.gain.value, audioCtx.currentTime);
          gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.45);
        } catch (error) {}
      }
      fadeTimer = window.setInterval(function() {
        if (!audio || audio.volume <= 0.1) {
          stop();
          return;
        }
        audio.volume = Math.max(0, audio.volume - 0.12);
      }, 45);
    }

    function start() {
      stop();
      try {
        if (!audio) {
          audio = new Audio(DIALUP_AUDIO);
          audio.preload = 'auto';
        }
        ensureAudioBoost();
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(function() {});
        }
        if (gainNode && audioCtx) {
          gainNode.gain.setValueAtTime(BASE_GAIN, audioCtx.currentTime);
        }
        audio.muted = false;
        audio.volume = 1;
        try {
          audio.currentTime = 0.85;
        } catch (seekError) {
          audio.currentTime = 0;
        }
        var playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function() {
            fallback = playModemSound();
          });
        }
      } catch (error) {
        fallback = playModemSound();
      }
    }

    return {
      start: start,
      stop: stop,
      fadeOut: fadeOut
    };
  }

  function injectDialupTrayIcon() {
    var tray = document.querySelector('.system-tray');
    var clock = document.getElementById('tray-clock');
    if (!tray || document.getElementById('dialup-tray-btn')) return;
    var btn = document.createElement('button');
    btn.id = 'dialup-tray-btn';
    btn.className = 'dialup-tray-btn';
    btn.type = 'button';
    btn.hidden = true;
    btn.setAttribute('aria-label', 'Inbelverbinding: verbonden met Internet (56.600 bps)');
    btn.title = 'Verbonden met Internet (56.600 bps) — Dubbelklik voor status';
    btn.innerHTML = '<img id="dialup-tray-img" src="' + DIALUP_ICONS + 'tray_rust.png" alt="" width="16" height="16" draggable="false">';
    if (clock && clock.parentNode === tray) tray.insertBefore(btn, clock);
    else tray.appendChild(btn);
  }

  function initDialup() {
    var win = document.getElementById('dialup-window');
    var form = document.getElementById('dialup-screen-connect');
    var connectBtn = document.getElementById('dialup-connect');
    var statusEl = document.getElementById('dialup-status');
    var bar = document.getElementById('dialup-progress-bar');
    var track = document.getElementById('dialup-progress-track');
    var audioEl = document.getElementById('dialup-audio');
    if (!win || !form || !connectBtn) return;

    injectDialupTrayIcon();

    var titleText = document.getElementById('dialup-title-text');
    var userInput = document.getElementById('dialup-user');
    var savePass = document.getElementById('dialup-save-pass');
    var phoneInput = document.getElementById('dialup-phone');
    var locationSelect = document.getElementById('dialup-location');
    var cancelDialBtn = document.getElementById('dialup-cancel-dial');
    var dontShowCheck = document.getElementById('dialup-dont-show');
    var establishedCloseBtn = document.getElementById('dialup-established-close');
    var moreInfoBtn = document.getElementById('dialup-more-info');
    var statusOkBtn = document.getElementById('dialup-status-ok');
    var disconnectBtn = document.getElementById('dialup-disconnect');
    var speedEl = document.getElementById('dialup-speed');
    var durationEl = document.getElementById('dialup-duration');
    var rxEl = document.getElementById('dialup-rx');
    var txEl = document.getElementById('dialup-tx');
    var trayBtn = document.getElementById('dialup-tray-btn');
    var trayImg = document.getElementById('dialup-tray-img');
    var miniTrayIcon = document.getElementById('dialup-minitray-icon');
    var miniTrayClock = document.getElementById('dialup-minitray-clock');
    var statusMiniIcon = document.getElementById('dialup-status-mini-icon');
    var leds = {
      oh: win.querySelector('[data-led="oh"]'),
      tx: win.querySelector('[data-led="tx"]'),
      rx: win.querySelector('[data-led="rx"]'),
      cd: win.querySelector('[data-led="cd"]')
    };

    var screens = {
      connect: document.getElementById('dialup-screen-connect'),
      dialing: document.getElementById('dialup-screen-dialing'),
      established: document.getElementById('dialup-screen-established'),
      status: document.getElementById('dialup-screen-status')
    };

    var screenMeta = {
      connect: {
        title: 'Verbinding maken',
        help: 'Vul uw gebruikersnaam, wachtwoord en telefoonnummer in en klik op Verbinden om in te bellen op Internet.'
      },
      dialing: {
        title: 'Verbinding maken met Internet',
        help: 'Windows kiest het inbelnummer en brengt via het 56K-modem verbinding tot stand.'
      },
      established: {
        title: 'Verbinding tot stand gebracht',
        help: 'U bent verbonden met Internet. Gebruik het knipperende pictogram rechtsonder op de taakbalk om de status te bekijken.'
      },
      status: {
        title: 'Verbonden met Internet',
        help: 'Bekijk de actuele verbindingsduur en verzonden/ontvangen bytes, of klik op Verbreken om op te hangen.'
      }
    };

    var locationPhones = {
      'Standaardlocatie': '06760-12321',
      'Thuis (Amsterdam)': '020-555-0195',
      'Kantoor (Rotterdam)': '010-555-0156'
    };

    var prefs = readJson(STORAGE.dialupPrefs, {
      username: 'bezoeker@mnrv.nl',
      savePassword: true,
      location: 'Standaardlocatie',
      phone: '06760-12321',
      skipEstablished: false
    });

    var connected = Boolean(readJson(STORAGE.dialup, false));
    var busy = false;
    var activeScreen = 'connect';
    var dialTimers = [];
    var ledBlinkTimer = null;
    var clockTimer = null;
    var blinkTimer = null;
    var connectedSince = null;
    var bytesRx = 0;
    var bytesTx = 0;
    var speedBps = '56.600 bps';
    var audioPlayer = createModemAudioPlayer(audioEl);

    if (prefs.username) userInput.value = prefs.username;
    savePass.checked = prefs.savePassword !== false;
    if (prefs.location && locationPhones[prefs.location]) locationSelect.value = prefs.location;
    if (prefs.phone) phoneInput.value = prefs.phone;
    dontShowCheck.checked = Boolean(prefs.skipEstablished);

    function savePrefs() {
      prefs = {
        username: userInput.value.trim() || 'bezoeker@mnrv.nl',
        savePassword: savePass.checked,
        location: locationSelect.value,
        phone: phoneInput.value.trim() || '06760-12321',
        skipEstablished: dontShowCheck.checked
      };
      writeJson(STORAGE.dialupPrefs, prefs);
    }

    function setLeds(active) {
      Object.keys(leds).forEach(function(key) {
        if (leds[key]) leds[key].classList.toggle('is-on', active.indexOf(key) !== -1);
      });
    }

    function stopLedBlink() {
      if (ledBlinkTimer) {
        window.clearInterval(ledBlinkTimer);
        ledBlinkTimer = null;
      }
    }

    function startHandshakeLedBlink(includeCd) {
      stopLedBlink();
      var tick = 0;
      ledBlinkTimer = window.setInterval(function() {
        if (!busy) {
          stopLedBlink();
          return;
        }
        tick += 1;
        var active = ['oh'];
        if (tick % 2 === 0 || tick % 3 === 0) active.push('tx');
        if (tick % 2 === 1 || tick % 4 === 0) active.push('rx');
        if (includeCd) active.push('cd');
        setLeds(active);
      }, 240);
    }

    function formatDuration(totalSeconds) {
      var hours = Math.floor(totalSeconds / 3600);
      var minutes = Math.floor((totalSeconds % 3600) / 60);
      var seconds = totalSeconds % 60;
      return String(hours).padStart(3, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    }

    function formatBytes(value) {
      return value.toLocaleString('nl-NL');
    }

    function formatClock() {
      var now = new Date();
      return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    }

    function setTrayIconFile(fileName) {
      var src = DIALUP_ICONS + fileName;
      if (trayImg) trayImg.src = src;
      if (miniTrayIcon) miniTrayIcon.src = src;
      if (statusMiniIcon) statusMiniIcon.src = src;
    }

    function updateTaskbarTitle(title) {
      var tbBtn = document.querySelector('.taskbar-window-btn[data-window="dialup-window"]');
      if (!tbBtn) return;
      tbBtn.setAttribute('aria-label', title);
      var label = tbBtn.querySelector('span');
      if (label) label.textContent = title;
    }

    function setScreen(name) {
      activeScreen = name;
      win.dataset.screen = name;
      Object.keys(screens).forEach(function(key) {
        if (screens[key]) screens[key].hidden = key !== name;
      });
      var meta = screenMeta[name] || screenMeta.connect;
      if (titleText) titleText.textContent = meta.title;
      win.setAttribute('data-context-help', meta.help);
      updateTaskbarTitle(meta.title);
      if (miniTrayClock) miniTrayClock.textContent = formatClock();
    }

    function updateStats() {
      var elapsed = connectedSince ? Math.max(0, Math.floor((Date.now() - connectedSince) / 1000)) : 0;
      if (speedEl) speedEl.textContent = speedBps;
      if (durationEl) durationEl.textContent = formatDuration(elapsed);
      if (rxEl) rxEl.textContent = formatBytes(bytesRx);
      if (txEl) txEl.textContent = formatBytes(bytesTx);
      if (miniTrayClock) miniTrayClock.textContent = formatClock();
      if (trayBtn) {
        trayBtn.title = 'Verbonden met Internet (' + speedBps + ') — Ontvangen: ' + formatBytes(bytesRx) + ' bytes | Verzonden: ' + formatBytes(bytesTx) + ' bytes';
      }
    }

    function clearDialTimers() {
      stopLedBlink();
      dialTimers.forEach(function(id) { window.clearTimeout(id); });
      dialTimers = [];
    }

    function stopConnectedLoops() {
      if (clockTimer) {
        window.clearInterval(clockTimer);
        clockTimer = null;
      }
      if (blinkTimer) {
        window.clearInterval(blinkTimer);
        blinkTimer = null;
      }
    }

    function startConnectedLoops() {
      stopConnectedLoops();
      if (!connectedSince) connectedSince = Date.now();
      if (bytesRx === 0) bytesRx = 2480;
      if (bytesTx === 0) bytesTx = 1140;
      updateStats();

      var pattern = ['tray_ontvangen.png', 'tray_beide.png', 'tray_rust.png', 'tray_verzenden.png', 'tray_ontvangen.png', 'tray_rust.png'];
      var step = 0;

      blinkTimer = window.setInterval(function() {
        if (!connected) return;
        var frame = pattern[step % pattern.length];
        step += 1;
        if (frame === 'tray_ontvangen.png') {
          bytesRx += 128 + Math.floor(Math.random() * 512);
        } else if (frame === 'tray_verzenden.png') {
          bytesTx += 64 + Math.floor(Math.random() * 240);
        } else if (frame === 'tray_beide.png') {
          bytesRx += 256 + Math.floor(Math.random() * 768);
          bytesTx += 96 + Math.floor(Math.random() * 320);
        }
        setTrayIconFile(frame);
        if (rxEl) rxEl.textContent = formatBytes(bytesRx);
        if (txEl) txEl.textContent = formatBytes(bytesTx);
      }, 280);

      clockTimer = window.setInterval(function() {
        if (!connected) return;
        updateStats();
      }, 1000);
    }

    function syncConnectedVisuals() {
      document.body.classList.toggle('dialup-connected', connected);
      if (trayBtn) trayBtn.hidden = !connected;
      if (connected) {
        startConnectedLoops();
      } else {
        stopConnectedLoops();
        connectedSince = null;
        bytesRx = 0;
        bytesTx = 0;
        setTrayIconFile('tray_rust.png');
        updateStats();
      }
    }

    function setProgress(percent, text, activeLeds) {
      if (statusEl) statusEl.textContent = text;
      if (bar) bar.style.width = percent + '%';
      if (track) track.setAttribute('aria-valuenow', String(percent));
      setLeds(activeLeds);
    }

    function abortDialing(returnToConnect) {
      clearDialTimers();
      audioPlayer.stop();
      busy = false;
      connectBtn.disabled = false;
      setLeds([]);
      setProgress(0, 'Verbinding geannuleerd.', []);
      if (returnToConnect) setScreen('connect');
    }

    function startDialing() {
      if (busy) return;
      savePrefs();
      busy = true;
      connectBtn.disabled = true;
      var dialNumber = phoneInput.value.trim() || '06760-12321';
      setScreen('dialing');
      setProgress(10, 'Modem wordt geïnitialiseerd...', ['oh']);
      audioPlayer.start();

      var steps = [
        { delay: 2400, pct: 24, text: 'Bezig met kiezen van ' + dialNumber + '...', leds: ['oh', 'tx'], blink: false },
        { delay: 8200, pct: 48, text: 'Wachten op antwoord van extern modem...', leds: ['oh', 'tx', 'rx'], blink: true, cd: false },
        { delay: 14400, pct: 74, text: 'Gebruikersnaam en wachtwoord verifiëren...', leds: ['oh', 'tx', 'rx'], blink: true, cd: false },
        { delay: 20200, pct: 92, text: 'Computer registreren op het netwerk...', leds: ['oh', 'tx', 'rx', 'cd'], blink: true, cd: true }
      ];

      steps.forEach(function(step) {
        dialTimers.push(window.setTimeout(function() {
          if (!busy) return;
          setProgress(step.pct, step.text, step.leds);
          if (step.blink) startHandshakeLedBlink(Boolean(step.cd));
        }, step.delay));
      });

      dialTimers.push(window.setTimeout(function() {
        if (!busy) return;
        stopLedBlink();
        setProgress(100, 'Verbonden met Internet (56.600 bps).', ['oh', 'tx', 'rx', 'cd']);
        busy = false;
        connectBtn.disabled = false;
        connected = true;
        connectedSince = Date.now();
        bytesRx = 2480;
        bytesTx = 1140;
        writeJson(STORAGE.dialup, true);
        audioPlayer.fadeOut();
        syncConnectedVisuals();
        if (prefs.skipEstablished) {
          setScreen('status');
          if (statusOkBtn) statusOkBtn.focus();
        } else {
          setScreen('established');
          if (establishedCloseBtn) establishedCloseBtn.focus();
        }
      }, 24500));
    }

    function disconnect() {
      clearDialTimers();
      audioPlayer.stop();
      busy = false;
      connected = false;
      connectBtn.disabled = false;
      writeJson(STORAGE.dialup, false);
      syncConnectedVisuals();
      setScreen('connect');
      closeWindow(win);
    }

    function openStatusWindow() {
      if (!connected) {
        setScreen('connect');
        showWindow('dialup-window');
        return;
      }
      setScreen('status');
      updateStats();
      showWindow('dialup-window');
      if (statusOkBtn) statusOkBtn.focus();
    }

    form.addEventListener('submit', function(event) {
      event.preventDefault();
      startDialing();
    });

    locationSelect.addEventListener('change', function() {
      var mapped = locationPhones[locationSelect.value];
      if (mapped) phoneInput.value = mapped;
      savePrefs();
    });

    [userInput, phoneInput, savePass].forEach(function(field) {
      field.addEventListener('change', savePrefs);
    });

    cancelDialBtn.addEventListener('click', function() {
      abortDialing(true);
    });

    dontShowCheck.addEventListener('change', savePrefs);

    establishedCloseBtn.addEventListener('click', function() {
      savePrefs();
      closeWindow(win);
    });

    moreInfoBtn.addEventListener('click', function() {
      savePrefs();
      setScreen('status');
      updateStats();
      if (statusOkBtn) statusOkBtn.focus();
    });

    statusOkBtn.addEventListener('click', function() {
      closeWindow(win);
    });

    disconnectBtn.addEventListener('click', function() {
      disconnect();
    });

    if (trayBtn) {
      trayBtn.addEventListener('dblclick', function() {
        openStatusWindow();
      });
      trayBtn.addEventListener('click', function() {
        if (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768) {
          openStatusWindow();
        }
      });
      trayBtn.addEventListener('keydown', function(event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openStatusWindow();
        }
      });
    }

    var observer = new MutationObserver(function() {
      var isHidden = win.classList.contains('hidden');
      if (isHidden) {
        if (busy) abortDialing(true);
        return;
      }
      if (connected && activeScreen === 'connect') {
        setScreen('status');
        updateStats();
      } else if (!connected && !busy && activeScreen !== 'connect') {
        setScreen('connect');
      } else {
        updateTaskbarTitle((screenMeta[activeScreen] || screenMeta.connect).title);
      }
    });
    observer.observe(win, { attributes: true, attributeFilter: ['class'] });

    setScreen(connected ? 'status' : 'connect');
    syncConnectedVisuals();
  }

  function initRunDialog() {
    var form = document.getElementById('run-form');
    var input = document.getElementById('run-command');
    var status = document.getElementById('run-status');
    if (!form) return;
    var commands = {
      notepad: 'notepad-window', 'notepad.exe': 'notepad-window',
      mspaint: 'paint-window', 'mspaint.exe': 'paint-window', paint: 'paint-window',
      calc: 'calculator-window', 'calc.exe': 'calculator-window',
      command: 'command-window', 'command.com': 'command-window', cmd: 'command-window',
      winver: 'winver-window', mnrv: 'about-window', explorer: 'computer-window',
      doom: 'doom-window', 'doom.exe': 'doom-window', freedoom: 'doom-window',
      dialup: 'dialup-window', inbellen: 'dialup-window'
    };
    form.addEventListener('submit', function(event) {
      event.preventDefault();
      var command = input.value.trim().toLowerCase();
      var target = commands[command];
      if (!target) {
        status.textContent = 'Kan het bestand "' + input.value.trim() + '" niet vinden.';
        return;
      }
      status.textContent = '';
      closeWindow(document.getElementById('run-window'));
      showWindow(target);
    });
  }

  function initCalculator() {
    var keys = document.getElementById('calculator-keys');
    var display = document.getElementById('calculator-display');
    if (!keys || !display) return;
    var expression = '';
    function calculate(value) {
      var match = value.match(/^(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);
      if (!match) throw new Error('invalid');
      var left = Number(match[1]);
      var right = Number(match[3]);
      var operator = match[2];
      if (operator === '+') return left + right;
      if (operator === '-') return left - right;
      if (operator === '*') return left * right;
      if (right === 0) throw new Error('division-by-zero');
      return left / right;
    }
    ['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+','C'].forEach(function(key) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'win-btn';
      button.textContent = key;
      button.addEventListener('click', function() {
        if (key === 'C') expression = '';
        else if (key === '=') {
          try {
            expression = String(calculate(expression));
          } catch (error) { expression = 'Fout'; }
        } else {
          if (expression === 'Fout') expression = '';
          expression += key;
        }
        display.textContent = expression || '0';
      });
      keys.appendChild(button);
    });
  }

  function init() {
    initStartMenuApps();
    initExplorer();
    initDisplayProperties();
    initRecycleBin();
    initNotepad();
    initPaint();
    initDialup();
    initRunDialog();
    initCalculator();
  }

  injectDesktopIcons();
  injectStartMenuItems();
  injectWindows();
  window.MNRVRetroApps = { showWindow: showWindow };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
