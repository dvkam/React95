export type MountedControl<Options> = {
  update: (options: Options) => void;
  destroy: () => void;
};

export type MountControl<Options> = (
  host: HTMLElement,
  options: Options
) => MountedControl<Options>;
