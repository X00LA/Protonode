/** An earlier state of a project. */
export interface ProjectVersion {
  /** Time when it was saved, for example "2026-12-29T13-05-07-123Z". Sorting by ID therefore sorts by time. */
  readonly id: string;
  /** Empty for versions that were only kept automatically */
  readonly name: string;
}

/** So many versions are always kept, no matter how quickly they were saved one after another. */
const LATEST_COUNT = 20;

const DAY = 24 * 60 * 60 * 1000;

/** The ID can be used as a file name. */
export function versionIdOf(time: Date): string {
  return time.toISOString().replace(/[:.]/g, "-");
}

export function isVersionId(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/.test(text) && !Number.isNaN(timeOfVersion(text).getTime());
}

export function timeOfVersion(id: string): Date {
  return new Date(id.replace(/T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/, "T$1:$2:$3.$4Z"));
}

/**
 * Chooses versions that can be deleted, so that a project does not grow forever.
 * Kept are all versions with a name, the latest ones, and the last one of every hour (for one day),
 * of every day (for 30 days) and of every month.
 */
export function versionsToRemove(versions: readonly ProjectVersion[], now: Date): string[] {
  const newestFirst = versions.toSorted((a, b) => (a.id < b.id ? 1 : -1));
  const periods = new Set<string>();
  return newestFirst
    .filter(({ id, name }, index) => {
      const age = now.getTime() - timeOfVersion(id).getTime();
      const month = id.slice(0, 7);
      const day = id.slice(0, 10);
      const hour = id.slice(0, 13);
      const period = age < DAY ? hour : age < 30 * DAY ? day : month;
      const isLastOfPeriod = !periods.has(period);
      // The last version of an hour is also the last one of its day and month, if nothing newer was found before.
      for (const passed of [hour, day, month]) periods.add(passed);
      return !isLastOfPeriod && index >= LATEST_COUNT && name === "";
    })
    .map(({ id }) => id);
}
