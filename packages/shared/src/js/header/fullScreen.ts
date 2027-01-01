import { determineShareUrl } from "../model/cityUrl";
import type { ViewStateManager } from "../state/ViewState";

function isIFrame(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return false;
  }
}

/** Shows the link only in an iframe, since it is redundant elsewhere. _header.scss also hides it on small screens. */
export default function initFullScreenLink(viewState: ViewStateManager): void {
  const link = document.querySelector<HTMLAnchorElement>(
    ".header-full-screen-icon-container",
  );
  if (!link || !isIFrame()) return;

  viewState.subscribeToCity("update full-screen link", (cityId) => {
    link.href = determineShareUrl(window.location.href, cityId);
    link.hidden = false;
  });
}
