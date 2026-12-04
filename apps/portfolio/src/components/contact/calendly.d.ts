/** The slice of Calendly's widget.js global that the contact page calls. */
interface Window {
  Calendly?: {
    initInlineWidget(options: { url: string; parentElement: HTMLElement }): void;
    initPopupWidget(options: { url: string }): void;
  };
}
