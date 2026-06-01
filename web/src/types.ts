export interface CreatedUrl {
  readonly id: string;
  readonly shortCode: string;
  readonly shortUrl: string;
  readonly createdAt: string;
}

export interface ApiErrorBody {
  readonly error?: string;
  readonly message?: string;
  readonly requestId?: string;
  readonly issues?: readonly unknown[];
}

export interface Component<E extends HTMLElement = HTMLElement> {
  readonly el: E;
}

export interface UrlFormHandle extends Component<HTMLFormElement> {
  focus(): void;
  setValue(value: string): void;
  reset(): void;
  setBusy(busy: boolean): void;
  setError(message: string | null): void;
}

export interface ResultChipHandle extends Component<HTMLDivElement> {
  setUrl(url: string): void;
  hide(): void;
  destroy(): void;
}

export interface CopyButtonHandle extends Component<HTMLButtonElement> {
  destroy(): void;
}

export interface StatusLineHandle extends Component<HTMLParagraphElement> {
  setBusy(text?: string): void;
  setError(text: string): void;
  clear(): void;
}
