/** The shape of a namespace in another language: the same keys as the Portuguese one, each with its own text. */
export type Messages<T> = { [K in keyof T]: T[K] extends string ? string : Messages<T[K]> }
