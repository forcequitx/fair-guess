//! Exponential and logarithm in integers. A value is `raw / 2^62`, so one step is about 2.2e-19.
//! The exponential and its table are adapted from `dm-math` in https://github.com/ajeeshRS/sprd
//! (MIT, see `licenses/sprd.txt`). Release builds keep overflow checks on, so an overflow stops the call.

const BITS: u32 = 62;
pub const ONE: u128 = 1 << BITS;

/// The input of `exp_neg` has fewer fractional bits, so that its product with `LOG2_E` fits.
pub const EXPONENT_BITS: u32 = 56;
/// Above this, `e^(-y)` is too small to write down.
pub const MAX_EXPONENT: i128 = 44;

/// Rounds down.
pub fn mul(a: u128, b: u128) -> u128 {
    (a * b) >> BITS
}

/// `e^(-y)` for `y` from 0 up to `MAX_EXPONENT`, with an error below 3e-15. Writes `y * log2(e)` as
/// `n + j/64 + r`, so that the result is a shift by `n`, a table entry for `j` and a short polynomial
/// for `r`.
pub fn exp_neg(y: u128) -> u128 {
    let exponent = (y * LOG2_E) >> EXPONENT_BITS;
    let n = (exponent >> BITS) as u32;
    let fraction = exponent & (ONE - 1);
    let j = (fraction >> 56) as usize;
    let t = mul(fraction & ((1 << 56) - 1), LN_2) as i128;

    let mut sum = 0;
    for coefficient in EXP_NEG_SERIES {
        sum = coefficient + ((sum * t) >> BITS);
    }
    mul(sum as u128, POWERS_OF_HALF[j]) >> n
}

/// `-ln(y)` for `y` above 0 and up to 1. Writes `y` as `2^(-k) * 2^(-j/64) * (1 - u)` with `u` below
/// 0.011. The series for `-ln(1 - u)` is then exact to the last few bits after nine terms.
pub fn neg_ln(y: u128) -> u128 {
    if y == ONE {
        return 0;
    }
    let k = y.leading_zeros() - ONE.leading_zeros() - 1;
    let scaled = y << k;
    let j = POWERS_OF_HALF.partition_point(|power| *power >= scaled) - 1;
    let u = ONE - (scaled << BITS) / POWERS_OF_HALF[j];

    let mut sum = 0;
    for term in (1..=9).rev() {
        sum = ONE / term + mul(sum, u);
    }
    k as u128 * LN_2 + j as u128 * LN_2 / 64 + mul(sum, u)
}

const LOG2_E: u128 = 6_653_256_548_922_161_246;
const LN_2: u128 = 3_196_577_161_300_663_915;

/// `(-1)^k / k!` for k = 5 down to 0.
const EXP_NEG_SERIES: [i128; 6] = [
    -38_430_716_820_228_233,
    192_153_584_101_141_163,
    -768_614_336_404_564_651,
    2_305_843_009_213_693_952,
    -4_611_686_018_427_387_904,
    4_611_686_018_427_387_904,
];

/// `2^(-j/64)` for j = 0 to 63.
const POWERS_OF_HALF: [u128; 64] = [
    4611686018427387904,
    4562008997483360349,
    4512867096753504463,
    4464254551929933550,
    4416165660797809419,
    4368594782566476878,
    4321536337207803251,
    4274984804801645281,
    4228934724888366668,
    4183380695828330266,
    4138317374168289834,
    4093739474014606996,
    4049641766413219908,
    4006019078736290889,
    3962866294075461077,
    3920178350641640941,
    3877950241171266237,
    3836177012338949768,
    3794853764176460055,
    3753975649497958757,
    3713537873331429433,
    3673535692356230935,
    3633964414346709481,
    3594819397621804119,
    3556096050500581047,
    3517789830763632898,
    3479896245120279830,
    3442410848681509921,
    3405329244438597040,
    3368647082747335039,
    3332360060817827770,
    3296463922209775076,
    3260954456333195553,
    3225827497954527522,
    3191078926708050276,
    3156704666612568285,
    3122700685593301682,
    3089062995008926926,
    3055787649183712190,
    3022870744944692570,
    2990308421163830843,
    2958096858305110056,
    2926232277976504838,
    2894710942486778865,
    2863529154407056491,
    2832683256137117140,
    2802169629476361550,
    2771984695199399577,
    2742124912636209756,
    2712586779256821376,
    2683366830260470360,
    2654461638169180747,
    2625867812425724110,
    2597581998995909751,
    2569600879975159024,
    2541921173199317625,
    2514539631859660218,
    2487453044122042215,
    2460658232750154058,
    2434152054732833796,
    2407931400915394245,
    2381993195634921490,
    2356334396359501942,
    2330951993331335645,
];
