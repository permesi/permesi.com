const themeToggle = document.querySelector("[data-theme-toggle]");

if (themeToggle) {
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const themeColors = document.querySelectorAll("[data-theme-color]");

  function updateThemeToggle() {
    const activeTheme = root.dataset.theme ?? (systemTheme.matches ? "dark" : "light");
    const nextTheme = activeTheme === "dark" ? "light" : "dark";
    themeToggle.dataset.nextTheme = nextTheme;
    themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
    if (root.dataset.theme) {
      for (const color of themeColors) {
        color.media = color.dataset.themeColor === activeTheme ? "all" : "not all";
      }
    }
  }

  themeToggle.addEventListener("click", () => {
    root.dataset.theme = themeToggle.dataset.nextTheme;
    try {
      localStorage.setItem("permesi-theme", root.dataset.theme);
    } catch {}
    updateThemeToggle();
  });
  systemTheme.addEventListener("change", updateThemeToggle);
  updateThemeToggle();
  themeToggle.hidden = false;
}

const codeBlocks = document.querySelectorAll("pre.giallo");
if (codeBlocks.length && "ResizeObserver" in window) {
  const codeSizes = new ResizeObserver(entries => {
    for (const { target: block } of entries) {
      if (block.scrollWidth > block.clientWidth) {
        block.tabIndex = 0;
      } else {
        block.removeAttribute("tabindex");
      }
    }
  });
  codeBlocks.forEach(block => codeSizes.observe(block));
}

const copyBlocks = document.querySelectorAll(".prose pre.giallo, .snippet-panel pre.giallo, .deployment pre.giallo");

if (copyBlocks.length && navigator.clipboard?.writeText) {
  const announcement = document.createElement("span");
  announcement.className = "visually-hidden";
  announcement.setAttribute("role", "status");
  document.querySelector("main").append(announcement);

  copyBlocks.forEach((block) => {
    const wrapper = document.createElement("div");
    wrapper.className = "command";
    block.replaceWith(wrapper);

    const button = document.createElement("button");
    button.className = "copy-button";
    button.type = "button";
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy code block");

    let reset;
    button.addEventListener("click", async () => {
      clearTimeout(reset);
      announcement.textContent = "";
      try {
        await navigator.clipboard.writeText(block.querySelector("code").textContent.trimEnd());
        button.textContent = "Copied";
        announcement.textContent = "Code copied to clipboard.";
      } catch {
        button.textContent = "Copy failed";
        announcement.textContent = "Select the code to copy it manually.";
      }
      reset = setTimeout(() => { button.textContent = "Copy"; }, 2000);
    });

    wrapper.append(block, button);
  });
}
