import type { ExportFile } from "./shape";

/** Details a person turned off were never put in the file, so there is nothing to strip here. */
export const renderJson = (file: ExportFile) => `${JSON.stringify(file, null, 2)}\n`;
