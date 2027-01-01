import { determineShareUrl } from "../model/cityUrl";
import type { ViewStateManager } from "../state/ViewState";

/**
 * Copy through a hidden text box. `execCommand` is deprecated, but it is the only way to copy in another site's iframe
 * that doesn't have `allow="clipboard-write"`.
 */
function copyThroughTextBox(value: string): boolean {
  const priorFocus = document.activeElement;
  const textBox = document.createElement("textarea");
  textBox.value = value;
  // Otherwise, phones may open the keyboard.
  textBox.readOnly = true;
  // Otherwise, focusing the text box may scroll the page.
  textBox.style.position = "fixed";
  textBox.style.top = "0";
  textBox.style.opacity = "0";
  document.body.append(textBox);
  textBox.select();
  const isCopied = document.execCommand("copy");
  textBox.remove();
  if (priorFocus instanceof HTMLElement) priorFocus.focus();
  return isCopied;
}

/** Returns whether the value was copied. */
async function copyToClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return copyThroughTextBox(value);
  }
}

function showTick(shareIcon: HTMLButtonElement): void {
  const linkIcon = shareIcon.querySelector<SVGElement>("svg.share-link-icon");
  const checkIcon = shareIcon.querySelector<SVGElement>("svg.share-check-icon");
  if (!linkIcon || !checkIcon) return;

  linkIcon.style.display = "none";
  checkIcon.style.display = "inline-block";
  setTimeout(() => {
    linkIcon.style.display = "inline-block";
    checkIcon.style.display = "none";
  }, 1000);
}

/** Tell screen readers whether the link was copied, since they can't see the tick. */
function announceCopy(status: HTMLElement, isCopied: boolean): void {
  status.textContent = isCopied ? "Link copied" : "Couldn't copy the link";
  // Empty it, so that the next copy is a change, which is what gets announced.
  setTimeout(() => {
    status.textContent = "";
  }, 1000);
}

export default function subscribeShareLink(viewState: ViewStateManager): void {
  const shareIcon = document.querySelector<HTMLButtonElement>(
    ".header-share-icon-container",
  );
  const fullScreenIcon = document.querySelector<HTMLAnchorElement>(
    ".header-full-screen-icon-container",
  );
  const status = document.querySelector<HTMLElement>(".header-share-status");
  if (!shareIcon || !fullScreenIcon || !status) return;

  shareIcon.addEventListener("click", async () => {
    const shareUrl = determineShareUrl(
      window.location.href,
      viewState.getValue().cityId,
    );
    const isCopied = await copyToClipboard(shareUrl);
    if (isCopied) showTick(shareIcon);
    announceCopy(status, isCopied);
  });

  viewState.subscribeToCity("update share link", (cityId) => {
    fullScreenIcon.href = determineShareUrl(window.location.href, cityId);
  });
}
