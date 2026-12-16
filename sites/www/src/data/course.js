// The course of the learning pages, read from course.json at build time. A unit with lessons
// is ready: the compiler supports what it teaches. A unit without lessons is coming later. A
// lesson is a page once it is written: its text is src/content/learn/<unit>/<lesson>.astro,
// and course.json marks it written, with its reading time and how it compares with Go
// ("familiar", "different" or "new"). The other lessons are listed and not linked.

import course from './course.json';

export const units = course.units;
export const ready = units.filter((unit) => unit.lessons);
export const later = units.filter((unit) => !unit.lessons);

export const href = (unit, lesson) => `/learn/${unit.slug}/${lesson.slug}/`;

// Every written lesson, in the order of the course.
export const written = ready.flatMap((unit, u) =>
  unit.lessons
    .map((lesson, l) => ({ unit, lesson, number: u + 1, position: l + 1, count: unit.lessons.length }))
    .filter(({ lesson }) => lesson.written),
);

export function neighbors(unitSlug, lessonSlug) {
  const i = written.findIndex(({ unit, lesson }) => unit.slug === unitSlug && lesson.slug === lessonSlug);
  return { previous: written[i - 1], next: written[i + 1] };
}

// The parts of every lesson, in their order, with the same ids and titles on every page so
// that a reader always knows where they are. The part go is shown only to readers who know Go.
export const parts = {
  program: 'The program',
  how: 'How it works',
  break: 'Break it',
  go: 'In Go',
};

export const marks = {
  familiar: { short: 'Familiar', long: 'Familiar from Go' },
  different: { short: 'Different', long: 'Different from Go' },
  new: { short: 'New', long: 'New in comeback' },
};
