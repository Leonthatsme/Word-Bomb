(() => {
  "use strict";

  const MAX_LIVES = 2;
  const LEADERBOARD_KEY = "word-bomb-leaderboard-v1";
  const APPEARANCE_KEY = "word-bomb-appearance-v1";
  const GAME_SETTINGS_KEY = "word-bomb-game-settings-v1";
  const FRAGMENTS = ["an", "ar", "at", "ch", "en", "er", "in", "on", "or", "sh", "st", "th", "un"];
  const TURN_TIMES = [6, 8, 10, 12, 15, 20, 30];
  const WORDS_PER_DIFFICULTY_STEP = 3;
  const MIN_DIFFICULTY_SECONDS = 6;
  const PLAYER_TWO_ADJUSTMENTS = [-3, -2, 0, 2, 3];
  const MIN_WORD_LENGTHS = [3, 4, 5, 6, 7, 8];
  const RARE_LETTERS = new Set(["j", "k", "q", "v", "w", "x", "y", "z"]);
  const THEMES = {
    midnight: { color: "#10172b" },
    ember: { color: "#211414" },
    ocean: { color: "#081a24" },
    forest: { color: "#101e18" },
    lavender: { color: "#1a1529" },
    rose: { color: "#281523" },
    paper: { color: "#f4efe3" },
    arctic: { color: "#eaf3f8" },
    sakura: { color: "#f7eaf0" },
    citrus: { color: "#f5f1d8" },
    slate: { color: "#151a20" },
    neon: { color: "#100b1b" }
  };
  const FONTS = {
    system: { ui: '"Segoe UI", Arial, sans-serif', mono: "Consolas, monospace" },
    mono: { ui: 'Consolas, "Courier New", monospace', mono: 'Consolas, "Courier New", monospace' },
    serif: { ui: 'Georgia, "Times New Roman", serif', mono: '"Courier New", monospace' },
    rounded: { ui: '"Trebuchet MS", Arial, sans-serif', mono: "Consolas, monospace" },
    classic: { ui: "Tahoma, Verdana, sans-serif", mono: "Consolas, monospace" },
    book: { ui: '"Palatino Linotype", "Book Antiqua", serif', mono: '"Courier New", monospace' },
    soft: { ui: '"Century Gothic", "Trebuchet MS", Arial, sans-serif', mono: "Consolas, monospace" },
    retro: { ui: '"Lucida Console", Monaco, monospace', mono: '"Lucida Console", Monaco, monospace' }
  };
  const CHALLENGE_BACKGROUNDS = {
    none: "",
    goo: "assets/goo-low-res.jpg",
    gooHd: "assets/goo-hd.jpg",
    grefg: "assets/grefg.jpg",
    slime: "assets/slime-meme.png",
    jokerSpongebob: "assets/joker-spongebob.png",
    robloxHell: "assets/roblox-hell.png",
    nightCity: "assets/night-city.png",
    sunsetCity: "assets/sunset-city.png",
    landscape: "assets/landscape.png"
  };
  const STRETCHED_CHALLENGE_BACKGROUNDS = new Set([
    "goo",
    "gooHd",
    "grefg",
    "slime",
    "jokerSpongebob",
    "robloxHell"
  ]);
  const DEFAULT_APPEARANCE = { theme: "midnight", font: "system" };
  const DEFAULT_GAME_SETTINGS = {
    turnSeconds: 12,
    playerTwoAdjustment: 0,
    minimumWordLength: 3,
    challengeBackground: "none",
    effects: {
      upsideDown: false,
      mirrorCombo: false,
      mirrorInput: false,
      wobble: false,
      reverseTimer: false,
      confetti: false,
      confettiOverload: false
    }
  };
  const WORD_DICTIONARY = window.WORD_BOMB_WORDS;

  if (!(WORD_DICTIONARY instanceof Set)) throw new Error("The offline word dictionary failed to load.");

  const setupScreen = document.querySelector("#setup-screen");
  const playScreen = document.querySelector("#play-screen");
  const resultScreen = document.querySelector("#result-screen");
  const setupForm = document.querySelector("#setup-form");
  const answerForm = document.querySelector("#answer-form");
  const playerTwoWrap = document.querySelector("#player-two-wrap");
  const playerTwoInput = document.querySelector("#player-two");
  const answerInput = document.querySelector("#answer-input");
  const prompt = document.querySelector("#prompt");
  const promptText = document.querySelector("#prompt-text");
  const challengeImage = document.querySelector("#challenge-image");
  const timerBar = document.querySelector("#timer-bar");
  const timerText = document.querySelector("#timer-text");
  const feedback = document.querySelector("#feedback");
  const playersBar = document.querySelector("#players-bar");
  const livesDisplay = document.querySelector("#lives-display");
  const turnLabel = document.querySelector("#turn-label");
  const finalScores = document.querySelector("#final-scores");
  const rulesDialog = document.querySelector("#rules-dialog");
  const customizeDialog = document.querySelector("#customize-dialog");
  const customizeStatus = document.querySelector("#customize-status");
  const settingsDialog = document.querySelector("#settings-dialog");
  const settingsStatus = document.querySelector("#settings-status");
  let mode = "solo";
  let players = [];
  let activePlayer = 0;
  let correctWordsInGame = 0;
  let usedWords = new Set();
  let currentFragment = "";
  let timerInterval = null;
  let transitionTimeout = null;
  let deadline = 0;
  let locked = false;
  let scoreStorageMessage = "";
  let appearanceNotice = "";
  let appearance = loadAppearance();
  let settingsNotice = "";
  let gameSettings = loadGameSettings();
  let currentTurnSeconds = DEFAULT_GAME_SETTINGS.turnSeconds;

  document.querySelectorAll(".mode-button").forEach((button) => {
    button.addEventListener("click", () => {
      mode = button.dataset.mode;
      document.querySelectorAll(".mode-button").forEach((option) => {
        const selected = option === button;
        option.classList.toggle("is-selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      playerTwoWrap.hidden = mode !== "duo";
      playerTwoInput.required = mode === "duo";
    });
  });

  setupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(setupForm);
    const names = [cleanName(formData.get("playerOne"))];
    if (mode === "duo") names.push(cleanName(formData.get("playerTwo")));
    if (names.some((name) => !name)) return;

    players = names.map((name) => ({ name, score: 0, lives: MAX_LIVES }));
    clearTransition();
    activePlayer = 0;
    correctWordsInGame = 0;
    usedWords = new Set();
    locked = false;
    setupScreen.hidden = true;
    resultScreen.hidden = true;
    playScreen.hidden = false;
    nextTurn();
  });

  answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (locked) return;
    const word = answerInput.value.trim().toLowerCase();
    const wordPattern = new RegExp(`^[a-z]{${gameSettings.minimumWordLength},32}$`);
    if (!wordPattern.test(word)) {
      showFeedback(`Use ${gameSettings.minimumWordLength}–32 letters with no spaces or punctuation.`, "error");
      answerInput.focus();
      return;
    }
    if (!word.includes(currentFragment)) {
      showFeedback(`Your word needs to include “${currentFragment}”.`, "error");
      answerInput.focus();
      return;
    }
    if (!WORD_DICTIONARY.has(word)) {
      showFeedback("That word isn't in the built-in dictionary. Try another word.", "error");
      answerInput.focus();
      return;
    }
    if (usedWords.has(word)) {
      showFeedback("That word has already been used this game.", "error");
      answerInput.focus();
      return;
    }

    usedWords.add(word);
    correctWordsInGame += 1;
    players[activePlayer].score += scoreWord(word);
    showFeedback(`${capitalize(word)} accepted! +${scoreWord(word)} points.`, "success");
    if (gameSettings.effects.confettiOverload) celebrateWord(true);
    else if (gameSettings.effects.confetti) celebrateWord();
    locked = true;
    clearInterval(timerInterval);
    renderPlayers();
    transitionTimeout = window.setTimeout(() => {
      transitionTimeout = null;
      if (!playScreen.hidden) advanceTurn();
    }, 850);
  });

  document.querySelector("#quit-button").addEventListener("click", () => {
    clearInterval(timerInterval);
    clearTransition();
    playScreen.hidden = true;
    setupScreen.hidden = false;
  });

  document.querySelector("#play-again-button").addEventListener("click", () => {
    const names = players.map((player) => player.name);
    players = names.map((name) => ({ name, score: 0, lives: MAX_LIVES }));
    clearTransition();
    activePlayer = 0;
    correctWordsInGame = 0;
    usedWords = new Set();
    resultScreen.hidden = true;
    playScreen.hidden = false;
    nextTurn();
  });

  document.querySelector("#home-button").addEventListener("click", () => {
    resultScreen.hidden = true;
    setupScreen.hidden = false;
  });

  document.querySelector("#rules-button").addEventListener("click", () => rulesDialog.showModal());
  document.querySelector("#close-rules-button").addEventListener("click", () => rulesDialog.close());
  rulesDialog.addEventListener("click", (event) => {
    if (event.target === rulesDialog) rulesDialog.close();
  });

  document.querySelector("#settings-button").addEventListener("click", () => {
    settingsStatus.textContent = settingsNotice || "Time changes apply on the next turn; minimum length and effects update right away.";
    settingsDialog.showModal();
  });
  document.querySelector("#close-settings-button").addEventListener("click", () => settingsDialog.close());
  settingsDialog.addEventListener("click", (event) => {
    if (event.target === settingsDialog) settingsDialog.close();
  });
  document.querySelector("#turn-seconds").addEventListener("change", (event) => {
    updateGameSetting("turnSeconds", Number(event.target.value));
  });
  document.querySelector("#player-two-adjustment").addEventListener("change", (event) => {
    updateGameSetting("playerTwoAdjustment", Number(event.target.value));
  });
  document.querySelector("#minimum-word-length").addEventListener("change", (event) => {
    updateGameSetting("minimumWordLength", Number(event.target.value));
  });
  document.querySelectorAll("[data-effect-setting]").forEach((input) => {
    input.addEventListener("change", () => {
      gameSettings.effects[input.dataset.effectSetting] = input.checked;
      applyGameSettings();
      saveGameSettings();
    });
  });
  document.querySelectorAll("[data-background-option]").forEach((button) => {
    button.addEventListener("click", () => {
      updateGameSetting("challengeBackground", button.dataset.backgroundOption);
    });
  });
  document.querySelector("#chaos-button").addEventListener("click", () => {
    Object.keys(gameSettings.effects).forEach((effect) => {
      gameSettings.effects[effect] = true;
    });
    applyGameSettings();
    saveGameSettings();
  });
  document.querySelector("#clear-effects-button").addEventListener("click", () => {
    Object.keys(gameSettings.effects).forEach((effect) => {
      gameSettings.effects[effect] = false;
    });
    applyGameSettings();
    saveGameSettings();
  });

  document.querySelector("#customize-button").addEventListener("click", () => {
    customizeStatus.textContent = appearanceNotice || "Your choices are saved on this device.";
    customizeDialog.showModal();
  });
  document.querySelector("#close-customize-button").addEventListener("click", () => customizeDialog.close());
  customizeDialog.addEventListener("click", (event) => {
    if (event.target === customizeDialog) customizeDialog.close();
  });
  document.querySelectorAll("[data-theme-option]").forEach((button) => {
    button.addEventListener("click", () => setAppearance("theme", button.dataset.themeOption));
  });
  document.querySelectorAll("[data-font-option]").forEach((button) => {
    button.addEventListener("click", () => setAppearance("font", button.dataset.fontOption));
  });
  document.querySelector("#surprise-button").addEventListener("click", () => {
    const themes = Object.keys(THEMES).filter((theme) => theme !== appearance.theme);
    const fonts = Object.keys(FONTS).filter((font) => font !== appearance.font);
    appearance = {
      theme: themes[Math.floor(Math.random() * themes.length)],
      font: fonts[Math.floor(Math.random() * fonts.length)]
    };
    applyAppearance();
    saveAppearance();
  });
  document.querySelector("#reset-customize-button").addEventListener("click", () => {
    appearance = { ...DEFAULT_APPEARANCE };
    applyAppearance();
    saveAppearance();
  });

  function loadAppearance() {
    try {
      const saved = JSON.parse(localStorage.getItem(APPEARANCE_KEY) || "null");
      if (!saved || typeof saved !== "object") return { ...DEFAULT_APPEARANCE };
      return {
        theme: Object.prototype.hasOwnProperty.call(THEMES, saved.theme) ? saved.theme : DEFAULT_APPEARANCE.theme,
        font: Object.prototype.hasOwnProperty.call(FONTS, saved.font) ? saved.font : DEFAULT_APPEARANCE.font
      };
    } catch (error) {
      appearanceNotice = "Saved appearance settings couldn't be loaded; defaults are active.";
      return { ...DEFAULT_APPEARANCE };
    }
  }

  function loadGameSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(GAME_SETTINGS_KEY) || "null");
      if (saved === null) return cloneDefaultSettings();
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
        settingsNotice = "Saved game settings were invalid; defaults are active.";
        return cloneDefaultSettings();
      }

      const effects = saved.effects && typeof saved.effects === "object" && !Array.isArray(saved.effects)
        ? saved.effects
        : {};
      const settings = cloneDefaultSettings();
      if (TURN_TIMES.includes(saved.turnSeconds)) settings.turnSeconds = saved.turnSeconds;
      if (PLAYER_TWO_ADJUSTMENTS.includes(saved.playerTwoAdjustment)) {
        settings.playerTwoAdjustment = saved.playerTwoAdjustment;
      }
      if (MIN_WORD_LENGTHS.includes(saved.minimumWordLength)) {
        settings.minimumWordLength = saved.minimumWordLength;
      }
      if (Object.prototype.hasOwnProperty.call(CHALLENGE_BACKGROUNDS, saved.challengeBackground)) {
        settings.challengeBackground = saved.challengeBackground;
      }
      Object.keys(settings.effects).forEach((effect) => {
        if (typeof effects[effect] === "boolean") settings.effects[effect] = effects[effect];
      });
      if (saved.turnSeconds !== settings.turnSeconds
        || saved.playerTwoAdjustment !== settings.playerTwoAdjustment
        || saved.minimumWordLength !== settings.minimumWordLength
        || (saved.challengeBackground !== undefined
          && saved.challengeBackground !== settings.challengeBackground)) {
        settingsNotice = "Some saved game settings were invalid; defaults are active for those options.";
      }
      return settings;
    } catch (error) {
      settingsNotice = "Saved game settings couldn't be loaded; defaults are active.";
      return cloneDefaultSettings();
    }
  }

  function cloneDefaultSettings() {
    return {
      ...DEFAULT_GAME_SETTINGS,
      effects: { ...DEFAULT_GAME_SETTINGS.effects }
    };
  }

  function updateGameSetting(name, value) {
    if (name === "turnSeconds" && !TURN_TIMES.includes(value)) return;
    if (name === "playerTwoAdjustment" && !PLAYER_TWO_ADJUSTMENTS.includes(value)) return;
    if (name === "minimumWordLength" && !MIN_WORD_LENGTHS.includes(value)) return;
    if (name === "challengeBackground" && !Object.prototype.hasOwnProperty.call(CHALLENGE_BACKGROUNDS, value)) return;
    gameSettings[name] = value;
    applyGameSettings();
    saveGameSettings();
  }

  function applyGameSettings() {
    document.querySelector("#turn-seconds").value = String(gameSettings.turnSeconds);
    document.querySelector("#player-two-adjustment").value = String(gameSettings.playerTwoAdjustment);
    document.querySelector("#minimum-word-length").value = String(gameSettings.minimumWordLength);
    document.querySelectorAll("[data-effect-setting]").forEach((input) => {
      input.checked = gameSettings.effects[input.dataset.effectSetting];
    });
    document.querySelectorAll("[data-background-option]").forEach((button) => {
      const selected = button.dataset.backgroundOption === gameSettings.challengeBackground;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    const backgroundUrl = CHALLENGE_BACKGROUNDS[gameSettings.challengeBackground];
    challengeImage.hidden = !backgroundUrl;
    challengeImage.classList.toggle(
      "is-stretched",
      STRETCHED_CHALLENGE_BACKGROUNDS.has(gameSettings.challengeBackground)
    );
    if (backgroundUrl && challengeImage.getAttribute("src") !== backgroundUrl) {
      challengeImage.setAttribute("src", backgroundUrl);
    } else if (!backgroundUrl) {
      challengeImage.removeAttribute("src");
    }
    Object.keys(gameSettings.effects).forEach((effect) => {
      const effectClass = effect.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      document.documentElement.classList.toggle(`effect-${effectClass}`, gameSettings.effects[effect]);
    });
    timerBar.classList.toggle("is-reversed", gameSettings.effects.reverseTimer);
  }

  function saveGameSettings() {
    try {
      localStorage.setItem(GAME_SETTINGS_KEY, JSON.stringify(gameSettings));
      settingsNotice = "Your settings are saved on this device.";
    } catch (error) {
      settingsNotice = "These settings couldn't be saved and will last only for this visit.";
    }
    settingsStatus.textContent = settingsNotice;
  }

  function applyAppearance() {
    document.documentElement.dataset.theme = appearance.theme;
    document.documentElement.dataset.font = appearance.font;
    document.querySelector('meta[name="theme-color"]').content = THEMES[appearance.theme].color;
    document.querySelectorAll("[data-theme-option]").forEach((button) => {
      const selected = button.dataset.themeOption === appearance.theme;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    document.querySelectorAll("[data-font-option]").forEach((button) => {
      const selected = button.dataset.fontOption === appearance.font;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function setAppearance(property, value) {
    if (property === "theme" && !Object.prototype.hasOwnProperty.call(THEMES, value)) return;
    if (property === "font" && !Object.prototype.hasOwnProperty.call(FONTS, value)) return;
    appearance[property] = value;
    applyAppearance();
    saveAppearance();
  }

  function saveAppearance() {
    try {
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
      appearanceNotice = "Your choices are saved on this device.";
    } catch (error) {
      appearanceNotice = "These choices couldn't be saved and will last only for this visit.";
    }
    customizeStatus.textContent = appearanceNotice;
  }

  function cleanName(value) {
    return String(value || "").trim().replace(/\s+/g, " ").slice(0, 16);
  }

  function scoreWord(word) {
    let score = word.length + (word.length >= 8 ? 3 : 0);
    for (const letter of word) if (RARE_LETTERS.has(letter)) score += 2;
    return score;
  }

  function chooseFragment() {
    const choices = FRAGMENTS.filter((fragment) => fragment !== currentFragment);
    return choices[Math.floor(Math.random() * choices.length)];
  }

  function nextTurn() {
    if (checkGameOver()) return;
    locked = false;
    renderPlayers();
    currentFragment = chooseFragment();
    promptText.textContent = currentFragment.toUpperCase();
    turnLabel.textContent = mode === "duo" ? `${players[activePlayer].name.toUpperCase()}'S TURN` : "YOUR TURN";
    answerInput.value = "";
    answerInput.disabled = false;
    answerForm.querySelector("button").disabled = false;
    showFeedback("Enter a real word that includes the combo.");
    renderLives();
    const playerAdjustment = mode === "duo" && activePlayer === 1 ? gameSettings.playerTwoAdjustment : 0;
    const difficultyReduction = Math.floor(correctWordsInGame / WORDS_PER_DIFFICULTY_STEP);
    currentTurnSeconds = Math.max(
      MIN_DIFFICULTY_SECONDS,
      gameSettings.turnSeconds + playerAdjustment - difficultyReduction
    );
    deadline = Date.now() + currentTurnSeconds * 1000;
    timerBar.style.width = gameSettings.effects.reverseTimer ? "0%" : "100%";
    timerBar.classList.remove("is-low");
    timerText.textContent = `${currentTurnSeconds.toFixed(1)}s`;
    clearInterval(timerInterval);
    timerInterval = window.setInterval(updateTimer, 100);
    answerInput.focus();
  }

  function updateTimer() {
    const remaining = Math.max(0, deadline - Date.now());
    const seconds = remaining / 1000;
    timerText.textContent = `${seconds.toFixed(1)}s`;
    const progress = remaining / (currentTurnSeconds * 1000);
    timerBar.style.width = `${(gameSettings.effects.reverseTimer ? 1 - progress : progress) * 100}%`;
    timerBar.classList.toggle("is-low", seconds <= 4);
    if (remaining === 0) loseLife();
  }

  function loseLife() {
    if (locked) return;
    locked = true;
    clearInterval(timerInterval);
    players[activePlayer].lives -= 1;
    renderPlayers();
    renderLives();
    showFeedback(`${players[activePlayer].name} ran out of time and lost a life.`, "error");
    transitionTimeout = window.setTimeout(() => {
      transitionTimeout = null;
      if (!playScreen.hidden) advanceTurn();
    }, 1100);
  }

  function advanceTurn() {
    clearTransition();
    if (checkGameOver()) return;
    if (mode === "duo") {
      let next = activePlayer;
      do {
        next = (next + 1) % players.length;
      } while (players[next].lives === 0);
      activePlayer = next;
    }
    nextTurn();
  }

  function checkGameOver() {
    const activePlayers = players.filter((player) => player.lives > 0);
    if (activePlayers.length > 0 && (mode === "solo" || activePlayers.length > 1)) return false;
    clearInterval(timerInterval);
    clearTransition();
    endGame(activePlayers[0] || null);
    return true;
  }

  function endGame(winner) {
    locked = true;
    playScreen.hidden = true;
    resultScreen.hidden = false;
    document.querySelector("#result-title").textContent = winner ? `${winner.name} wins!` : "Round over!";
    document.querySelector("#result-copy").textContent = mode === "duo"
      ? "The last player with a life takes the round."
      : `You scored ${players[0].score} points. Can you beat it next time?`;
    finalScores.replaceChildren();
    players.slice().sort((a, b) => b.score - a.score).forEach((player) => {
      const row = document.createElement("div");
      row.className = "final-score-row";
      const name = document.createElement("span");
      name.textContent = player.name;
      const score = document.createElement("strong");
      score.textContent = `${player.score} PTS`;
      row.append(name, score);
      finalScores.append(row);
    });
    saveScores(players);
    renderLeaderboard();
  }

  function renderPlayers() {
    playersBar.replaceChildren();
    players.forEach((player, index) => {
      const pill = document.createElement("div");
      pill.className = "player-pill";
      pill.classList.toggle("is-active", index === activePlayer && !playScreen.hidden);
      pill.classList.toggle("is-out", player.lives === 0);
      const name = document.createElement("span");
      name.className = "player-name";
      name.textContent = player.name;
      const score = document.createElement("span");
      score.className = "player-score";
      score.textContent = `${player.score} pts`;
      pill.append(name, score);
      playersBar.append(pill);
    });
  }

  function renderLives() {
    const player = players[activePlayer];
    if (!player) return;
    livesDisplay.replaceChildren();
    for (let index = 0; index < MAX_LIVES; index += 1) {
      const dot = document.createElement("span");
      dot.className = `life-dot${index >= player.lives ? " is-lost" : ""}`;
      livesDisplay.append(dot);
    }
    livesDisplay.setAttribute("aria-label", `${player.lives} ${player.lives === 1 ? "life" : "lives"} remaining`);
  }

  function showFeedback(message, kind = "") {
    feedback.textContent = message;
    feedback.classList.toggle("is-error", kind === "error");
    feedback.classList.toggle("is-success", kind === "success");
  }

  function celebrateWord(overload = false) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (overload) {
      document.querySelectorAll(".confetti-rain").forEach((rain) => rain.remove());
      const rain = document.createElement("div");
      rain.className = "confetti-rain";
      rain.setAttribute("aria-hidden", "true");
      for (let index = 0; index < 180; index += 1) {
        const particle = document.createElement("i");
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.setProperty("--fall-delay", `${Math.random() * 0.65}s`);
        particle.style.setProperty("--fall-duration", `${1.7 + Math.random() * 1.5}s`);
        particle.style.setProperty("--fall-size", `${5 + Math.random() * 8}px`);
        particle.style.setProperty("--fall-drift", `${Math.random() * 90 - 45}px`);
        rain.append(particle);
      }
      document.body.append(rain);
      window.setTimeout(() => rain.remove(), 3700);
      return;
    }

    const celebration = document.createElement("div");
    celebration.className = "confetti-burst";
    celebration.setAttribute("aria-hidden", "true");
    ["✦", "✧", "★", "✦", "✧", "★", "✦", "✧"].forEach((symbol) => {
      const particle = document.createElement("span");
      particle.textContent = symbol;
      celebration.append(particle);
    });
    document.querySelector(".challenge-panel").append(celebration);
    window.setTimeout(() => celebration.remove(), 1000);
  }

  function saveScores(roundPlayers) {
    const scores = readScores();
    roundPlayers.forEach((player) => scores.push({ name: player.name, score: player.score }));
    scores.sort((a, b) => b.score - a.score);
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(scores.slice(0, 10)));
      scoreStorageMessage = "";
    } catch (error) {
      scoreStorageMessage = "This browser couldn't save the leaderboard.";
    }
  }

  function readScores() {
    try {
      const scores = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || "[]");
      if (!Array.isArray(scores)) {
        scoreStorageMessage = "Saved leaderboard data is invalid.";
        return [];
      }
      return scores.filter((entry) => entry && typeof entry.name === "string" && Number.isFinite(entry.score));
    } catch (error) {
      scoreStorageMessage = "Saved scores couldn't be read in this browser.";
      return [];
    }
  }

  function renderLeaderboard() {
    const list = document.querySelector("#leaderboard-list");
    const empty = document.querySelector("#leaderboard-empty");
    const scores = readScores().sort((a, b) => b.score - a.score).slice(0, 5);
    list.replaceChildren();
    document.querySelector(".leaderboard-note").textContent = scoreStorageMessage || "Saved in this browser only";
    empty.hidden = scores.length > 0;
    scores.forEach((entry, index) => {
      const item = document.createElement("li");
      item.className = "leaderboard-item";
      const rank = document.createElement("span");
      rank.className = "leaderboard-rank";
      rank.textContent = String(index + 1).padStart(2, "0");
      const name = document.createElement("span");
      name.textContent = entry.name;
      const score = document.createElement("span");
      score.className = "leaderboard-score";
      score.textContent = `${entry.score} pts`;
      item.append(rank, name, score);
      list.append(item);
    });
  }

  function capitalize(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  function clearTransition() {
    if (transitionTimeout !== null) window.clearTimeout(transitionTimeout);
    transitionTimeout = null;
  }

  applyAppearance();
  applyGameSettings();
  renderLeaderboard();
})();
