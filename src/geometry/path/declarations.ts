/**
 * @internal
 * Decimal places kept in path numbers: enough for sub-pixel precision, short enough to keep the text small.
 */
const PATH_DECIMALS = 3;

/**
 * @internal
 * `10 ** PATH_DECIMALS`: multiply, round and divide by it to keep `PATH_DECIMALS` places.
 */
const PATH_ROUNDING = 10 ** PATH_DECIMALS;

/**
 * @internal
 */
const FULL_TURN_DEGREES = 360;

/**
 * @internal
 * Angle 0 points up (12 o'clock) and grows clockwise, like a clock or a pie chart.
 */
const QUARTER_TURN_DEGREES = 90;

/**
 * @internal
 * Catmull-Rom to Bezier: the control points sit one sixth of the neighbors' distance away.
 */
const CURVE_TENSION_DIVISOR = 6;

export { PATH_DECIMALS, PATH_ROUNDING, FULL_TURN_DEGREES, QUARTER_TURN_DEGREES, CURVE_TENSION_DIVISOR };
