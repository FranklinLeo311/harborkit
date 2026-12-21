export interface IconSetInfo { prefix: string; name: string; about: string; count: number; width: number; height: number; license: string; licenseUrl: string; author: string; url: string }
/** Version of this package. */
export declare const VERSION: string;
/** jsDelivr address of the icons folder of this version, for setIconBase(). */
export declare const CDN: string;
/** Every icon pack in this package. */
export declare const sets: IconSetInfo[];
/** Number of icons in all packs. */
export declare const total: number;
/** A whole pack, as in icons/<prefix>.json: pass it to registerIconSet() from harborkit. */
export interface IconPack { prefix: string; width: number; height: number; icons: Record<string, string | [string, number, number]> }
