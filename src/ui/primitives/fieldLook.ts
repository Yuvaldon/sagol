// How every field looks (D-545): a filled capsule without a line around it, its name small above it where its words begin, and
// the action's color around the one that is being written in.

export const FIELD = 'flex flex-col gap-xs'
export const FIELD_LABEL = 'px-lg text-label font-semibold text-text-muted'
export const FIELD_ERROR = 'px-lg text-label text-status-rejected'
const FILLED = 'w-full bg-inner text-input text-text outline-focus md:text-control data-invalid:outline-2 data-invalid:outline-status-rejected'
export const FIELD_BOX = `min-h-tab rounded-full ${FILLED}`
/** A few lines of text: a capsule's corners would cut them. */
export const FIELD_AREA = `resize-none rounded-card px-lg py-md ${FILLED} data-focused:outline-2`
