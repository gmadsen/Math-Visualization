#!/usr/bin/env node
// ABOUTME: Unit tests for the figures drawn on planes (js/figures/plane-scene.mjs and the pages' scene files), without
// ABOUTME: a browser: the arithmetic, the layouts, pixels and points of a plane, and every figure's opening picture.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { topicSlugs } from './lib/site-files.mjs';
import { WIDE, box, div, fmt, layout, mul, narrowHeight, num, record, rich } from '../js/figures/plane-scene.mjs';
import { EXTRA, FIGURES as MECHANICS, LAGRANGE, PAIRS as MASSES, action as brokenAction, energyOf, kicked, pairMotion, path as centralPath, pits, pitsField, round as roundTrip, spring as springState, step as eulerStep, walk as eulerWalk } from '../js/figures/mechanics-planes-scene.mjs';
import { FIGURES as OPTIMUM, MAKE, NET, PAIRS as JOBS, PRICE, SHAPE, SYSTEM, TOWNS, best as bestValue, chance, corners as cornersOf, counted, cutSize, holds as allowed, income, isMatching, offer, open as openEdges, send as sendUnit, short as shortEdges, value as flowValue, whole as isWhole } from '../js/figures/optimum-planes-scene.mjs';
import { FIGURES as SPACETIME, answer as answerBack, boost as lorentzBoost, both as addSpeeds, chain as boostChain, energy as shellEnergy, gamma as lorentzFactor, hits as lampHits, mass as pairMass, places as rodPlaces, push as boostMatrix, square as intervalOf, times as matrixTimes, years as twinYears } from '../js/figures/spacetime-planes-scene.mjs';
import { FIGURES as QUANTUM, all as allPaths, chain as pathChain, density as boxDensity, distance as atomDistance, hermite as oscillatorState, left as boxLeft, packet as freePacket, radial as atomRadial, scatter as wallScatter, shoot as shootRight, width as packetWidth, zeros as shootZeros } from '../js/figures/quantum-planes-scene.mjs';
import { FIGURES as DECISIONS, backup as bestStep, best as bestValues, errors as stepErrors, improve as improvePolicy, values as policyValues, worth as actionWorth } from '../js/figures/decision-planes-scene.mjs';
import { FIGURES as FIELD, bundle as fieldBundle, charge as fieldCharge, moved as waveSeen, omega as waveOmega, parts as turnParts } from '../js/figures/field-planes-scene.mjs';
import { FIGURES as ENSEMBLE, both as sharedWays, coarser as coarserCoupling, counts as particleCounts, crowd as crowdMeans, entropy as stateEntropy, filled as stateFilled, logWays, magnet as isingSquare, means as fieldMeans, onsager as isingMean, upper as upperLevel } from '../js/figures/ensemble-planes-scene.mjs';
import { FIGURES as GRAVITY, ROUND as danceRound, L2 as hillPoint, away as tangleCurve, crossings, danceRun, drift as hillMotion, drop as frameDrop, energy as trioEnergy, fly as trioFly, euler as eulerPoints, hill as framePotential, known as knownDance, pull as trioPull, rest as gapsRest, spin as trioSpin, step as tangleStep, strength as gapStrength } from '../js/figures/gravity-planes-scene.mjs';
import { FIGURES as SPINOR, MASS as spinorMass, apply as spinorApply, commute as lettersCommute, energy as seaEnergy, flow as spinorFlow, level as spinLevel, vector as spinorVector } from '../js/figures/spinor-planes-scene.mjs';
import { FIGURES as FALLING, fall as fallTo, history as worldHistory, outward as outwardLight, ring as waveRing, spins as holeSpins, voyage as holeVoyage } from '../js/figures/falling-planes-scene.mjs';
import { FIGURES as STEERING, CELLS as roadCells, bend as pathBend, best as bestGain, bill as gainBill, dice as diceChances, drive as driveCar, mean as diceMean, park as parkCar, reach as carReach, rest as roadRest, toll as pathToll } from '../js/figures/steering-planes-scene.mjs';
import { FIGURES as PAYOFF, GAME as gameTable, GROUPS as gameGroups, KICK as gameKick, SQUARE as gameSquare, floor as kickFloor, gain as bidGain, pay as gamePay, regret as gameRegret, roof as kickRoof, shapley as gameShapley, worse as gameWorse } from '../js/figures/payoff-planes-scene.mjs';
import { FIGURES as VACUUM, ENERGIES as fockEnergies, MOMENTA as fockMomenta, action as fieldAction, cost as higgsCost, height as stringHeight, pictures as wickPictures, run as runCoupling, share as waveEnergy, term as wickTerm, total as fockTotal } from '../js/figures/vacuum-planes-scene.mjs';
import { FIGURES as GAUGE, FORM as gaugeForm, LOOP as gaugeLoop, SIGNS as ringSigns, UNIT as gaugeUnit, along as carryAlong, around as gaugeAround, called as gaugeName, defect as turnDefect, density as knotDensity, edge as cellEdge, inverse as quatInverse, linking as ringLinking, regauge, times as quatTimes, total as knotTotal } from '../js/figures/gauge-planes-scene.mjs';
import { FIGURES as STRING, SPIN as stringSpin, counts as stringCounts, free as freeStrings, guide as stringGuide, pair2 as windingEnergy, string as stringPoint, sums as stringSums } from '../js/figures/string-planes-scene.mjs';
import { FIGURES as QUBIT, ball as blochPoint, blame as codeBlame, chsh as chshValue, gate as blochGate, search as groverSearch, tangle as qubitTangle } from '../js/figures/qubit-planes-scene.mjs';
import { FIGURES as SOLITON, back as sentBack, bound as boundStates, chain as pendulumChain, flow as laxFlow, toda as todaRun, top as topEigenvalue, turns as chainTurns, twoWaves } from '../js/figures/soliton-planes-scene.mjs';
import { FIGURES as FINANCE, call as callPrice, copies as callCopies, implied as impliedVolatility, normal as normalChance, path as financePath, plan as stopPlan, steps as pathSteps } from '../js/figures/finance-planes-scene.mjs';
import { FIGURES as ESTIMATE, dice as estimateDice, error as walkError, look as lookAt, move as moveOn, steady as steadyFilter, step as filterStep, track as trackShip } from '../js/figures/estimate-planes-scene.mjs';
import { FIGURES as REWARD, cliff as cliffPath, factor as growFactor, journeys as journeyMeans, machines as machineWins, ride as rideValues } from '../js/figures/reward-planes-scene.mjs';
import { FIGURES as BELIEF, belief as tigerBelief, blind as blindSteps, counting as countingSteps, endless as endlessLines, envelope as lineEnvelope, exact as exactLines, gain as listenGain, longer as longerPlans, patience as listenPatience, sampled as sampledLines, top as topLine } from '../js/figures/belief-planes-scene.mjs';
import { FIGURES as COMPLEX } from '../js/figures/complex-planes-scene.mjs';
import { FIGURES as PDE, boxHeat, erfc, slopes, twoHumps } from '../js/figures/pde-planes-scene.mjs';
import { FIGURES as MANIFOLD, MAPS, around, bumps, eight, flow, legs, onCircle, polar, rank, turns } from '../js/figures/manifold-planes-scene.mjs';
import { COVER, CURVES, FIGURES as ANALYSIS, LISTED, SWING, TERMS, covers, greedy, keeps, mean, partial, rate, smooth, ROUGH, stage, sums, total, variation } from '../js/figures/analysis-planes-scene.mjs';
import { FIGURES as COHOMOLOGY, cech, degree, jumps, line as onLine, sections, sequence, top as topDegree } from '../js/figures/cohomology-planes-scene.mjs';
import { CURVES as CUBICS, FIELDS, FIGURES as LFUNCTIONS, FORMS as EIGENFORMS, atOne, classNumber, corrected, curveCoefficients, curvePoints, etaProduct, kept, kronecker, lambda, onAxis, powers as primePowers, product as eulerProduct, trace as curveTrace, zeta } from '../js/figures/lfunction-planes-scene.mjs';
import { CLASSES, FIELDS as ADJOINED, FIGURES as GALOIS, ROOTS4, SERIES, SIGNS, auto, conjugates, factored, fixed, generated, kept as keptRelations, order as orderOf, phi, powerOfTwo, realRoots } from '../js/figures/galois-planes-scene.mjs';
import { FIGURES as SHEAVES, agrees, axioms, equalOn, fibres, runs, zeroIn } from '../js/figures/sheaf-planes-scene.mjs';
import { FIGURES as DIRICHLET, combine, complete, divisorSums, multiplicative, perron, powers, primePowers as splitPowers, series } from '../js/figures/dirichlet-planes-scene.mjs';
import { FIGURES as MODULI, S3 as CORNERS, bad as cubicDisc, cross as crossRatio, different, fits as keepsSides, jAt, jLambda, jOf, joined, rounds, six as sixValues } from '../js/figures/moduli-planes-scene.mjs';
import { FIGURES as CHOW, MAPS as RATIONAL, common as commonPoints, euler as eulerNumber, gcd as commonDivisor, selfNumber } from '../js/figures/chow-planes-scene.mjs';
import { FIGURES as ETALE, curve as curveNumbers, cycles, fixed as fixedPoints, parts, solutions as rootsModulo, surface as surfaceNumbers, torsion } from '../js/figures/etale-planes-scene.mjs';
import { FIGURES as RIEMANNIAN, apart, boxArea, carried, ricci, segment, spread as parting, triangle } from '../js/figures/riemannian-planes-scene.mjs';
import { FIGURES as INFORMATION, channel, divergence, entropy, fisher, kraft, typical, wrong } from '../js/figures/information-planes-scene.mjs';
import { FANO, FIGURES as PROJECTIVE, chord, collinear, crossRatio as lineRatio, meetings, triples } from '../js/figures/projective-planes-scene.mjs';
import { FIGURES as HYPERBOLIC, act, angle as cornerAngle, cayley, detour, distance, inTile, segment as arc, semicircle } from '../js/figures/hyperbolic-planes-scene.mjs';
import { CUBICS as REP_CUBICS, CURVES as REP_CURVES, FIGURES as GALOIS_REP, GROUPS as INERTIA, PRIMES as FIRST_PRIMES, average, fixedVectors, inBasis, points as pointsModulo, powerTrace, roots as rootsOfCubic } from '../js/figures/galois-rep-planes-scene.mjs';
import { FIGURES as CONVEX, PAIRS, PRICES, RULES, bent, center as centralPoint, chordGap, descent, gap as setGap, nearest as nearestInTriangle, noisy, psd, shrink, slopes as slopesAt, spans } from '../js/figures/convex-planes-scene.mjs';
import { FIGURES as SYMPLECTIC, FLOWS, FORCES, PAIRS as BRACKETS, area as signedArea, follow as flowPath, omega, section as cylinderCurve, shadow, spin, zeros as cylinderZeros } from '../js/figures/symplectic-planes-scene.mjs';
import { FIGURES as ALGEBRAIC, OFFSETS, double as doubleCover, ell, forbidden, meet as meetQuartic, monomial, orders, oval, pinch, planeGenus, poly, quartic, zerosOf } from '../js/figures/curve-planes-scene.mjs';
import { FIGURES as MORPHISMS, cubicZeros, limits as arcLimits, over as fiberOver, overS, pairs as samePairs } from '../js/figures/morphism-planes-scene.mjs';
import { BEST, FIGURES as SOBOLEV, bump as smoothBump, energy as stringEnergy, inclusion, integral, norms as lineNorms, potential, power as powerIn, slope as bumpSlope, smoothed } from '../js/figures/sobolev-planes-scene.mjs';
import { FIGURES as FROBENIUS, POLY, PRIMES as SMALL, TYPES, above as idealsAbove, classes as splitClasses, eta as etaForm, factors as factorsMod, form as quadraticForm, moves, orbit as frobeniusOrbit, primesTo, roots as splitRoots, shape, shares } from '../js/figures/frobenius-planes-scene.mjs';
import { FIGURES as LIEALG, GRID as DIAGONAL, PAIR as TWO_FLOWS, RANK2, SIX as ROOTS_SL3, ad, bracket as commutator, cartan, det as armsDet, killing, series as twoSeries, split as intoParts, spot, type as armsType, way } from '../js/figures/liealg-planes-scene.mjs';
import { BUMPS, DECAY, FIGURES as HARMONIC, PERIODIC, SPREAD, erf, heat as warmth, overlap, peak, theta as thetaSums, tops, values as characterValues } from '../js/figures/harmonic-planes-scene.mjs';
import { FIGURES as HECKE, FORMS as QSERIES, MOVES, PRIMES as RAMANUJAN, TAU as TAUS, apply as heckeList, built, chains as chainCount, defect, distinct, down as stepDown, hecke, holds as holdsPoint, points as heckePoints, reduce as toDomain, share as barHeight, sigma as powerSum, skew, sublattices, twelve } from '../js/figures/hecke-planes-scene.mjs';
import { FIGURES as DYNAMICS, TURNS as FLOW_TURNS, apart as flowGap, back, blob, cycle as loopOf, energy, exponent, kind as linearKind, arrives as hitsFixedPoint, limit as mapLimit, linear as linearFlow, logistic, lorenz, orbit as flowOrbit, pair, radius, share, sides as sideChanges, stable as restStable, vdp, word as binaryWord } from '../js/figures/dynamics-planes-scene.mjs';
import { BOARD, FIELDS as POTENTIALS, FIGURES as POTENTIAL_FIGURES, INNER, TERMS as ADDED, between as potentialBetween, caught, hill, kernel as poissonKernel, lift as liftCell, mean as circleMean, round as onceRound, warm } from '../js/figures/potential-planes-scene.mjs';
import { FIGURES as DERIVED, cohomology as pieceCohomology, cone as coneDims, cut as cutComplex, gcd as commonFactor, line as lineCohomology, times as timesModulo } from '../js/figures/derived-planes-scene.mjs';
import { FIGURES as SITES, closure as coveredOpens, glue as glueSections, inside as openInside, pull as pullSieve, push as pushForward, roots as unityRoots, seen as rationalRoots, sieve as sieveOf, union as unionOf } from '../js/figures/site-planes-scene.mjs';
import { FIGURES as BUNDLES, curvature as bandCurvature, field as planeField, parts as fixedParts, profile as surfaceProfile, signature as formSignature, signs as jointSigns, turns as fieldTurns, whitney as whitneyClasses } from '../js/figures/class-planes-scene.mjs';
import { FIGURES as CLASSFIELD, PLUS as quadraticPlus, conductors as characterConductors, factors as primeExponents, forms as reducedForms, generated as unitSubgroup, mirror as mirrorLattice, paths as unitPaths, ray as rayClass, square5, tower as classTower, units as unitsModulo } from '../js/figures/classfield-planes-scene.mjs';
import { FIGURES as SPECTRUM, FORCE as stringForce, distance as spectrumDistance, factor as plateauFactor, left as leftHalf, missing as seriesRest, partial as seriesPart, residual as boxResidual, share as spectralShare, smallest as smallestSingular, tones as drumTones, turns as symbolTurns } from '../js/figures/spectrum-planes-scene.mjs';
import { COUNTS as pointCounts, FIGURES as HEIGHTS, GRAM as heightPairing, LEHMER, NUMBERS as smallNumbers, POINTS as heightPoints, excess as heightExcess, gap as angleGap, hat as canonicalHeight, image as imageOf, local as localHeights, mahler as mahlerMeasure, mirror as mirrorRoots, multiples as pointMultiples, orbit as conjugatesOf, quality as abcQuality, rad as radical, roots as polynomialRoots, tall as heightOf } from '../js/figures/height-planes-scene.mjs';
import { FIGURES as RESIDUES, classes as primeClasses, half as gaussHalf, inverse as inverseMod, partial as gaussPath, points as diagonalPoints, powers as powersMod, primes as oddPrimes, rule as symbolRule, solutions as squareRoots, symbol as jacobiSymbol } from '../js/figures/residue-planes-scene.mjs';
import { CURVES as contactCurves, FIGURES as BEZOUT, cube as cubeRoots, cross as lineCross, eliminate as circleResultant, groups as rootGroups, meet as ellipsesMeet, onCircle as lineOnCircle, pascal as pascalPoints, quadratic as quadraticRoots, roots as bezoutRoots, zeros as resultantZeros } from '../js/figures/bezout-planes-scene.mjs';
import { FIGURES as DUALITY, changes as copyMeets, closed as closedOnEdges, crossings as cutCrossings, dot as loopDot, loop as torusLoop, meet as loopsMeet, odd as oddSquares, page as circlePage, parallel as torusLines, stairs as stripStairs, times as bettiProduct, total as circleTotal, values as edgeValues, wrap as wrapPath } from '../js/figures/duality-planes-scene.mjs';
import { FIGURES as MORSE, PEAKS as torusPeaks, SPOTS as landSpots, contour as levelCurves, critical as criticalPoint, descents as torusDescents, eigen as formEigen, flood as landFlood, index as formIndex, land as landHeight, negative as negativePart, pieces as torusPieces, region as belowLevel, rims as bandRims, ring as torusHeight, second as secondDerivatives, slope as heightSlope, surface as closedSurface, turns as circleTurns, well as familyValue, wells as familyPoints } from '../js/figures/morse-planes-scene.mjs';
import { FIGURES as CALABI, ZOO as threefolds, chern as chernCoefficients, choose as binomials, euler as chiFromChern, hodge as hodgeEntry, orbit as hodgeOrbit, orders as formOrders, ratio as fractionText, tau as legendreTau, turn as tauTurn } from '../js/figures/calabi-planes-scene.mjs';
import { CURVES as birchCurves, FIGURES as BIRCH, GRAM as heightMatrix, add as addRational, coefficients as heckeNumbers, growth as productGrowth, leading as leadingValue, lvalue as realL, opposite as negativePoint, pair as birchPairing, primes as primeList, quartic as quarticSolutions, solutions as solutionCount, times as multiplePoint } from '../js/figures/birch-planes-scene.mjs';
import { FIGURES as KBUNDLES, GROUPS as finiteGroups, TABLE as sphereBundles, character as chernCharacter, det as columnDet, eigen as gluingAngles, index as toeplitzIndex, side as circleSide, stable as stableRank, symbol as toeplitzSymbol } from '../js/figures/bundle-planes-scene.mjs';
import * as TOPOS from '../js/figures/topos-planes-scene.mjs';
import * as COHERENCE from '../js/figures/coherence-planes-scene.mjs';
import * as THETA from '../js/figures/theta-planes-scene.mjs';
import * as FIXPOINT from '../js/figures/fixpoint-planes-scene.mjs';
import * as NERVE from '../js/figures/nerve-planes-scene.mjs';
import * as LEVEL from '../js/figures/level-planes-scene.mjs';
import * as ADDITIVE from '../js/figures/additive-planes-scene.mjs';
import * as MIRROR from '../js/figures/dual-planes-scene.mjs';
import * as STACKS from '../js/figures/quotient-planes-scene.mjs';
import * as HODGE from '../js/figures/period-planes-scene.mjs';
import * as FREY from '../js/figures/frey-planes-scene.mjs';
import * as FRACTION from '../js/figures/fraction-planes-scene.mjs';
import * as OPERATOR from '../js/figures/operator-planes-scene.mjs';
import * as PROBE from '../js/figures/probe-planes-scene.mjs';
import * as BEND from '../js/figures/bend-planes-scene.mjs';
import * as TRUTH from '../js/figures/truth-planes-scene.mjs';
import * as KNOT from '../js/figures/knot-planes-scene.mjs';
import * as SPHERES from '../js/figures/sphere-planes-scene.mjs';
import * as BODIES from '../js/figures/body-planes-scene.mjs';
import * as PATHS from '../js/figures/path-planes-scene.mjs';
import * as GERMS from '../js/figures/germ-planes-scene.mjs';
import * as ADELES from '../js/figures/adele-planes-scene.mjs';
import * as TRACES from '../js/figures/trace-planes-scene.mjs';
import * as TWISTS from '../js/figures/twist-planes-scene.mjs';
import * as CAYLEY from '../js/figures/cayley-planes-scene.mjs';
import * as LIFT from '../js/figures/lift-planes-scene.mjs';
import * as INDEX from '../js/figures/index-planes-scene.mjs';
import * as AUTO from '../js/figures/automorphic-planes-scene.mjs';
import * as ENTIRE from '../js/figures/growth-planes-scene.mjs';
import * as COCYCLES from '../js/figures/cocycle-planes-scene.mjs';
import * as TORSORS from '../js/figures/torsor-planes-scene.mjs';
import * as NODAL from '../js/figures/node-planes-scene.mjs';
import * as GENERA from '../js/figures/genus-planes-scene.mjs';
import * as ABELIAN from '../js/figures/abelian-planes-scene.mjs';
import * as SIEVES from '../js/figures/sieve-planes-scene.mjs';
import * as CIPHERS from '../js/figures/cipher-planes-scene.mjs';
import * as BORDISM from '../js/figures/bordism-planes-scene.mjs';
import * as BLOWUPS from '../js/figures/blowup-planes-scene.mjs';
import * as HANDLES from '../js/figures/handle-planes-scene.mjs';
import * as AMPLE from '../js/figures/ample-planes-scene.mjs';
import * as CHARP from '../js/figures/charp-planes-scene.mjs';
import * as SHEETS from '../js/figures/sheet-planes-scene.mjs';
import * as MOONSHINE from '../js/figures/moonshine-planes-scene.mjs';
import * as DESCENT from '../js/figures/descent-planes-scene.mjs';
import * as VERTEX from '../js/figures/vertex-planes-scene.mjs';
import * as MORI from '../js/figures/mori-planes-scene.mjs';
import * as STABLE from '../js/figures/stable-planes-scene.mjs';
import * as AVERAGE from '../js/figures/average-planes-scene.mjs';
import * as CENSUS from '../js/figures/census-planes-scene.mjs';
import * as ZETAS from '../js/figures/zeta-planes-scene.mjs';
import * as MOTIVES from '../js/figures/motive-planes-scene.mjs';
import * as DOMAIN from '../js/figures/domain-planes-scene.mjs';
import * as CMULT from '../js/figures/multiplier-planes-scene.mjs';
import * as QUILLEN from '../js/figures/quillen-planes-scene.mjs';
import * as RECIPRO from '../js/figures/reciprocity-planes-scene.mjs';
import * as CONES from '../js/figures/cone-planes-scene.mjs';
import * as STRAND from '../js/figures/strand-planes-scene.mjs';
import * as COVEC from '../js/figures/covector-planes-scene.mjs';
import * as MUTATE from '../js/figures/mutation-planes-scene.mjs';
import * as CARRY from '../js/figures/transport-planes-scene.mjs';
import * as RECKON from '../js/figures/reckon-planes-scene.mjs';
import * as DATUM from '../js/figures/datum-planes-scene.mjs';
import * as WEYL from '../js/figures/weyl-planes-scene.mjs';
import * as TOWER from '../js/figures/tower-planes-scene.mjs';
import * as ENUMERATE from '../js/figures/enumerate-planes-scene.mjs';
import * as TROPIC from '../js/figures/tropic-planes-scene.mjs';
import * as ACCURACY from '../js/figures/accuracy-planes-scene.mjs';
import * as GMT from '../js/figures/rough-planes-scene.mjs';
import * as RICCI from '../js/figures/shrink-planes-scene.mjs';
import * as GLUE from '../js/figures/glue-planes-scene.mjs';
import * as DIVISION from '../js/figures/division-planes-scene.mjs';
import * as RIGID from '../js/figures/rigid-planes-scene.mjs';
import * as FILLER from '../js/figures/fill-planes-scene.mjs';
import * as CHAOS from '../js/figures/chaos-planes-scene.mjs';
import * as MAASS from '../js/figures/maass-planes-scene.mjs';
import * as KAHLER from '../js/figures/hermitian-planes-scene.mjs';
import * as BIGON from '../js/figures/bigon-planes-scene.mjs';
import * as COVERS from '../js/figures/cover-planes-scene.mjs';
import * as UNITLOG from '../js/figures/unit-planes-scene.mjs';
import * as CRYSTAL from '../js/figures/crystal-planes-scene.mjs';
import * as ATLAS from '../js/figures/atlas-planes-scene.mjs';
import * as CONDENSE from '../js/figures/condense-planes-scene.mjs';
import * as ANGLES from '../js/figures/angle-planes-scene.mjs';
import * as SPECIAL from '../js/figures/series-planes-scene.mjs';
import * as WAVELET from '../js/figures/wavelet-planes-scene.mjs';
import * as ARROWLIFT from '../js/figures/family-planes-scene.mjs';
import * as STAIRS from '../js/figures/staircase-planes-scene.mjs';
import * as RESOLVE from '../js/figures/resolve-planes-scene.mjs';
import * as EVOLVE from '../js/figures/evolve-planes-scene.mjs';
import { CURVES as PLANE, FIGURES as DERHAM, exact, fibre as differentials, fraction, hasPrimitive, hodge, part, reduce } from '../js/figures/derham-planes-scene.mjs';
import { EDGES, FIGURES as WALK, HILLS, HOUSE, TELL, apart as apartWalk, bottleneck, eigenvalues, gap, law, lift as toTop, metropolis, only, ring as ringWalk, unmet, walk } from '../js/figures/walk-planes-scene.mjs';
import { FIGURES as STATISTICS, LEVELS, SPREADS, TURNS, TWO as HYPOTHESES, below as normalBelow, bell as normalBell, draws, error, errors, exact as exactSpread, hump, loglik, relative } from '../js/figures/statistics-planes-scene.mjs';
import { FIGURES as LEARNING, CUTS, GROWTH, agree as agreement, best as bestCut, boxOf, complexity, dice, guesses, halfPlane, labelings, parts as errorParts, risk as cutRisk, rules as signRules, sample as examples, share as errorShare, shrink as shrinkLearning } from '../js/figures/learning-planes-scene.mjs';
import { FIGURES as RARE, LAWS, cost as pathCost, entropy as relativeEntropy, exitTime, logTail, pressure as chainLog, shares as shareOf, spot as spotRare, sticky, wander } from '../js/figures/rare-planes-scene.mjs';
import { FIGURES as HIGHDIM, RULES as rules, SETS as growing, ball as ballVolume, below as normalBelowHighdim, distances, inside as insideOf, samples, slice as cubeSlice, spread as spreadOf, squash, strip as beltShare } from '../js/figures/highdim-planes-scene.mjs';
import { FIGURES as MARTINGALE, MADE as made, between as untilWall, chances as chancesOf, decided as decidedAt, gain as winChance, mean as meanOf, motion as brownPath, split as trendAndRest, stopped, wander as gamePath } from '../js/figures/martingale-planes-scene.mjs';
import { FIGURES as EIGEN, GAPS as gapLaws, LARGEST, LINES as pointLines, ZEROS, added, covariance as noiseCovariance, eigen, gapsOf, half as semicircleEigen, halfBelow, longest, miss as semicircleError, noise as pastur, shuffle, wigner } from '../js/figures/eigen-planes-scene.mjs';
import { FIGURES as LIFE, drift as geneDrift, family, hunt, nextShare, play, winExact, winLimit, winMoran } from '../js/figures/life-planes-scene.mjs';
import { FIGURES as KERNEL, KERNELS as similar, RINGS as ringPoints, TWO as twoGroups, after as afterData, border as zeroBorder, bump, fitRidge, form as gramForm, frequencies, lowest as lowestOf, solve as solveLinear, table as gramTable, waves as meanWave, widest } from '../js/figures/kernel-planes-scene.mjs';
import { FIGURES as PGM, LOOP as loopEdges, NET as netArrows, PATH as pathEdges, RING as ringEdges, SHAPES as threeShapes, STAR as starEdges, beliefs, elbo as lowerBound, equalPairs, exact as exactChances, gibbs as gibbsRun, given as chanceGiven, local as squareChance, openPaths, remove as eliminate, round as roundGap, separated } from '../js/figures/graph-planes-scene.mjs';
import { FIGURES as DATA, CLOUD as cloudPoints, FACE as facePicture, FALL as fallLists, RING as ringCloud, SPOTS as lineSpots, TRIANGLES as twoTriangles, WEB as webLinks, eigen as symmetricEigen, energy as graphEnergy, laplacian, layers as svdLayers, left as leftOver, miss as squaredMiss, ranks as pageRanks, sketch as randomSketch, split as spectralSplit, spread as spreadAt, stack as stackLayers, widest as widestSpread } from '../js/figures/data-planes-scene.mjs';
import { FIGURES as GENES, ROW as geneRow, STRAND as rnaStrand, TEXT as geneText, X as wordX, Y as wordY, back as stepBack, estimates as mutationEstimates, follow as followPath, leaves as leafChance, other as otherLetter, pairs as mostPairs, scores as alignScores, signs as signMeans, together as jointLog, viterbi as bestStates } from '../js/figures/gene-planes-scene.mjs';
import { FIGURES as NETS, broken as brokenLine, carried as signalShare, clip as clipConvex, descend as downhill, gap as lineGap, hits as foldHits, inner as innerError, nearest as nearestSolution, output as netOutput, pieces as planePieces, risk as newError, solve as solveSmall, tent as oneFold, train as trainWide, unit as unitValue, wave as targetWave } from '../js/figures/net-planes-scene.mjs';
import { FIGURES as FISHER, above as gapAbove, angle as fisherAngle, apart as bellDistance, between as coinDistance, cost as shareCost, density as bellDensity, divergence as coinDivergence, flow as downhillFlow, loss as bellLoss, mean as logisticFisher, odds as logOdds, psi as coinPsi, score as bellScore, shares as headShares, shortest as shortestBells, straight as straightBells, tosses as twoTosses } from '../js/figures/fisher-planes-scene.mjs';
import { FIGURES as SCORE, back as wayBack, CLEAN, DATA as TWO_PEAKS, density as mixDensity, guess as bestGuess, melted, misfit as shareGap, peaks as mixPeaks, score as mixScore, starts as bellStarts, TIMES as WALK_TIMES, TWINS, walkers as langevinWalkers } from '../js/figures/score-planes-scene.mjs';
import { FIGURES as CAUSE, act as actOn, look as lookAtCause, mixed as mixedCloud, open as pathOpen, paths as doorPaths, slopes as threeSlopes, studies as fortyStudies, TRUE as TRUE_SLOPE, types as fourTypes, withDrug, without as withoutDrug } from '../js/figures/cause-planes-scene.mjs';
import { FIGURES as CLOUDS, apart as barDistance, bars as barsOf, CLOUD as SIX, crowded, DIRTY, filled as filledBy, growing as growingCells, LOLLY, loose as looseEnds, mapper as mapperGraph, meet as discsMeet, NET as RING_NET, rank as rankOf, RING as CROOKED, runs as runsOf, steps as stepBars, VIEW as VIEWS } from '../js/figures/shape-planes-scene.mjs';
import { FIGURES as PADIC, ball, nearest as nearestNumber, order, place, sides, size, solvable, squares, val as power, witness } from '../js/figures/padic-planes-scene.mjs';
import { BENT, FIGURES as STOCHASTIC, REWARDS, SEEDS, bell, below as normal, brownian, call, gains, lift, running, spread, steps as stepSums, thin, wavy } from '../js/figures/stochastic-planes-scene.mjs';
import { FIGURES as SURFACES, CHANGES, angle, corner, exists, follow, glued, hurwitz, missing, nearest, sheet } from '../js/figures/riemann-planes-scene.mjs';
import { FIGURES as LIE, after, closure, conjugated, equal, kinds, parked, rotation, traceExp } from '../js/figures/lie-planes-scene.mjs';
import { EQUATIONS, FIGURES as RINGS, NONZERO, PLANE_CURVES, above, away, bezout, colength, components, depth5, factors, fibreDim, minimal, primes as primeFactors, quotient, times, val } from '../js/figures/ring-planes-scene.mjs';
import { FIGURES as SCHEMES, TILES, chainOf, cubic, fibre, meet, primesOf, valueAt } from '../js/figures/scheme-planes-scene.mjs';
import { FIGURES as REPRESENTATIONS, INDUCED, TABLES, clebsch, dimension, fourier, inPower, inner, integrand, orbit as orbitOfColours, partsS3, smaller, spanOfLetters } from '../js/figures/representation-planes-scene.mjs';
import { FIGURES as ELLIPTIC, SQUARE as LEMNISCATE, TWO, disc, multiples, onCurve, plus, points, roots as cubicRoots, tower } from '../js/figures/elliptic-planes-scene.mjs';
import { FIGURES as MODULAR, CUBE, SQUARE, area, below, height, orbit, ratio, tau, turned } from '../js/figures/modular-planes-scene.mjs';
import { FIGURES as INTEGERS, IDEALS, PRIMES, has, ideal, index, inside, kind, name, norm, product, roots, smallest } from '../js/figures/integer-planes-scene.mjs';
import { FIGURES as FORMS, along, clashes, clock, fits, minors, pulled, rim, square, INSIDE } from '../js/figures/form-planes-scene.mjs';
import { FIGURES as LOGIC, PREMISES, SIZES, between, binders, eliminated, ponens, quantifiers, show, termModel, truth } from '../js/figures/logic-planes-scene.mjs';
import * as SPECTRAL from '../js/figures/spectral-planes-scene.mjs';
import * as GRAPHS from '../js/figures/graph-kit.mjs';
import * as COMPLEXITY from '../js/figures/complexity-planes-scene.mjs';
import * as ZFC from '../js/figures/zfc-planes-scene.mjs';
import * as CHANCE from '../js/figures/chance-planes-scene.mjs';
import * as COUNTING from '../js/figures/counting-planes-scene.mjs';
import * as TYPE from '../js/figures/type-planes-scene.mjs';
import * as MACHINE from '../js/figures/machine-planes-scene.mjs';
import * as NETWORK from '../js/figures/network-planes-scene.mjs';
import * as ORDER from '../js/figures/order-planes-scene.mjs';
import * as FORBIDDEN from '../js/figures/forbidden-planes-scene.mjs';
import * as SIMPLEX from '../js/figures/simplex-planes-scene.mjs';
import * as CODE from '../js/figures/code-planes-scene.mjs';
import * as MODEL from '../js/figures/model-planes-scene.mjs';
import * as FORCING from '../js/figures/forcing-planes-scene.mjs';
import * as RAMSEY from '../js/figures/ramsey-planes-scene.mjs';
import * as TABLEAU from '../js/figures/tableau-planes-scene.mjs';
import * as POLYTOPE from '../js/figures/polytope-planes-scene.mjs';
import * as MATROID from '../js/figures/matroid-planes-scene.mjs';
import * as PARTITION from '../js/figures/partition-planes-scene.mjs';
import * as DESIGN from '../js/figures/design-planes-scene.mjs';
import * as EXPANDER from '../js/figures/expander-planes-scene.mjs';
import { FIGURES as FUNCTIONAL } from '../js/figures/functional-planes-scene.mjs';

const PAGES = { 'evolve-planes': EVOLVE.FIGURES, 'resolve-planes': RESOLVE.FIGURES, 'staircase-planes': STAIRS.FIGURES, 'family-planes': ARROWLIFT.FIGURES, 'wavelet-planes': WAVELET.FIGURES, 'series-planes': SPECIAL.FIGURES, 'angle-planes': ANGLES.FIGURES, 'condense-planes': CONDENSE.FIGURES, 'atlas-planes': ATLAS.FIGURES, 'crystal-planes': CRYSTAL.FIGURES, 'unit-planes': UNITLOG.FIGURES, 'cover-planes': COVERS.FIGURES, 'bigon-planes': BIGON.FIGURES, 'hermitian-planes': KAHLER.FIGURES, 'maass-planes': MAASS.FIGURES, 'chaos-planes': CHAOS.FIGURES, 'fill-planes': FILLER.FIGURES, 'rigid-planes': RIGID.FIGURES, 'division-planes': DIVISION.FIGURES, 'glue-planes': GLUE.FIGURES, 'shrink-planes': RICCI.FIGURES, 'rough-planes': GMT.FIGURES, 'accuracy-planes': ACCURACY.FIGURES, 'tropic-planes': TROPIC.FIGURES, 'enumerate-planes': ENUMERATE.FIGURES, 'tower-planes': TOWER.FIGURES, 'weyl-planes': WEYL.FIGURES, 'datum-planes': DATUM.FIGURES, 'reckon-planes': RECKON.FIGURES, 'transport-planes': CARRY.FIGURES, 'mutation-planes': MUTATE.FIGURES, 'covector-planes': COVEC.FIGURES, 'strand-planes': STRAND.FIGURES, 'cone-planes': CONES.FIGURES, 'reciprocity-planes': RECIPRO.FIGURES, 'quillen-planes': QUILLEN.FIGURES, 'multiplier-planes': CMULT.FIGURES, 'domain-planes': DOMAIN.FIGURES, 'motive-planes': MOTIVES.FIGURES, 'zeta-planes': ZETAS.FIGURES, 'census-planes': CENSUS.FIGURES, 'average-planes': AVERAGE.FIGURES, 'stable-planes': STABLE.FIGURES, 'mori-planes': MORI.FIGURES, 'vertex-planes': VERTEX.FIGURES, 'descent-planes': DESCENT.FIGURES, 'moonshine-planes': MOONSHINE.FIGURES, 'sheet-planes': SHEETS.FIGURES, 'charp-planes': CHARP.FIGURES, 'ample-planes': AMPLE.FIGURES, 'handle-planes': HANDLES.FIGURES, 'blowup-planes': BLOWUPS.FIGURES, 'bordism-planes': BORDISM.FIGURES, 'cipher-planes': CIPHERS.FIGURES, 'sieve-planes': SIEVES.FIGURES, 'abelian-planes': ABELIAN.FIGURES, 'genus-planes': GENERA.FIGURES, 'node-planes': NODAL.FIGURES, 'torsor-planes': TORSORS.FIGURES, 'cocycle-planes': COCYCLES.FIGURES, 'growth-planes': ENTIRE.FIGURES, 'automorphic-planes': AUTO.FIGURES, 'index-planes': INDEX.FIGURES, 'lift-planes': LIFT.FIGURES, 'cayley-planes': CAYLEY.FIGURES, 'twist-planes': TWISTS.FIGURES, 'trace-planes': TRACES.FIGURES, 'adele-planes': ADELES.FIGURES, 'germ-planes': GERMS.FIGURES, 'path-planes': PATHS.FIGURES, 'body-planes': BODIES.FIGURES, 'sphere-planes': SPHERES.FIGURES, 'knot-planes': KNOT.FIGURES, 'truth-planes': TRUTH.FIGURES, 'bend-planes': BEND.FIGURES, 'probe-planes': PROBE.FIGURES, 'operator-planes': OPERATOR.FIGURES, 'fraction-planes': FRACTION.FIGURES, 'frey-planes': FREY.FIGURES, 'data-planes': DATA, 'gene-planes': GENES, 'net-planes': NETS, 'fisher-planes': FISHER, 'score-planes': SCORE, 'cause-planes': CAUSE, 'shape-planes': CLOUDS, 'period-planes': HODGE.FIGURES, 'quotient-planes': STACKS.FIGURES, 'dual-planes': MIRROR.FIGURES, 'additive-planes': ADDITIVE.FIGURES, 'belief-planes': BELIEF, 'reward-planes': REWARD, 'estimate-planes': ESTIMATE, 'finance-planes': FINANCE, 'soliton-planes': SOLITON, 'qubit-planes': QUBIT, 'level-planes': LEVEL.FIGURES, 'nerve-planes': NERVE.FIGURES, 'fixpoint-planes': FIXPOINT.FIGURES, 'theta-planes': THETA.FIGURES, 'coherence-planes': COHERENCE.FIGURES, 'topos-planes': TOPOS.FIGURES, 'bundle-planes': KBUNDLES, 'birch-planes': BIRCH, 'calabi-planes': CALABI, 'morse-planes': MORSE, 'duality-planes': DUALITY, 'bezout-planes': BEZOUT, 'residue-planes': RESIDUES, 'height-planes': HEIGHTS, 'spectrum-planes': SPECTRUM, 'string-planes': STRING, 'gauge-planes': GAUGE, 'vacuum-planes': VACUUM, 'eigen-planes': EIGEN, 'life-planes': LIFE, 'kernel-planes': KERNEL, 'graph-planes': PGM, 'payoff-planes': PAYOFF, 'steering-planes': STEERING, 'falling-planes': FALLING, 'spinor-planes': SPINOR, 'gravity-planes': GRAVITY, 'spectral-planes': SPECTRAL.FIGURES, 'complexity-planes': COMPLEXITY.FIGURES, 'zfc-planes': ZFC.FIGURES, 'chance-planes': CHANCE.FIGURES, 'counting-planes': COUNTING.FIGURES, 'type-planes': TYPE.FIGURES, 'ensemble-planes': ENSEMBLE, 'field-planes': FIELD, 'decision-planes': DECISIONS, 'quantum-planes': QUANTUM, 'spacetime-planes': SPACETIME, 'optimum-planes': OPTIMUM, 'walk-planes': WALK, 'statistics-planes': STATISTICS, 'learning-planes': LEARNING, 'rare-planes': RARE, 'highdim-planes': HIGHDIM, 'martingale-planes': MARTINGALE, 'harmonic-planes': HARMONIC, 'liealg-planes': LIEALG, 'frobenius-planes': FROBENIUS, 'sobolev-planes': SOBOLEV, 'morphism-planes': MORPHISMS, 'curve-planes': ALGEBRAIC, 'symplectic-planes': SYMPLECTIC, 'convex-planes': CONVEX, 'galois-rep-planes': GALOIS_REP, 'hyperbolic-planes': HYPERBOLIC, 'projective-planes': PROJECTIVE, 'information-planes': INFORMATION, 'riemannian-planes': RIEMANNIAN, 'etale-planes': ETALE, 'chow-planes': CHOW, 'moduli-planes': MODULI, 'mechanics-planes': MECHANICS, 'stochastic-planes': STOCHASTIC, 'complex-planes': COMPLEX, 'dirichlet-planes': DIRICHLET, 'sheaf-planes': SHEAVES, 'pde-planes': PDE, 'manifold-planes': MANIFOLD, 'analysis-planes': ANALYSIS, 'form-planes': FORMS, 'integer-planes': INTEGERS, 'modular-planes': MODULAR, 'elliptic-planes': ELLIPTIC, 'representation-planes': REPRESENTATIONS, 'cohomology-planes': COHOMOLOGY, 'scheme-planes': SCHEMES, 'lfunction-planes': LFUNCTIONS, 'ring-planes': RINGS, 'galois-planes': GALOIS, 'lie-planes': LIE, 'riemann-planes': SURFACES, 'padic-planes': PADIC, 'derham-planes': DERHAM, 'logic-planes': LOGIC, 'machine-planes': MACHINE.FIGURES, 'network-planes': NETWORK.FIGURES, 'order-planes': ORDER.FIGURES, 'forbidden-planes': FORBIDDEN.FIGURES, 'simplex-planes': SIMPLEX.FIGURES, 'functional-planes': FUNCTIONAL, 'classfield-planes': CLASSFIELD, 'class-planes': BUNDLES, 'site-planes': SITES, 'derived-planes': DERIVED, 'potential-planes': POTENTIAL_FIGURES, 'dynamics-planes': DYNAMICS, 'hecke-planes': HECKE };

test('complex arithmetic and how a number is written', () => {
  assert.deepEqual(mul([1, 2], [3, -1]), [5, 5]);
  assert.deepEqual(div([5, 5], [3, -1]), [1, 2]);
  assert.equal(num(-0.001), '0');
  assert.equal(fmt([0, -1]), '−i');
  assert.equal(fmt([1.5, 1]), '1.5 + i');
  assert.equal(rich('a^{2} < b_n'), 'a<sup>2</sup> &lt; b<sub>n</sub>');
});

test('a handle keeps to its grid, its line and its allowed places, and pixels lead back to points', () => {
  let z = [1, 0];
  const drawn = record((fig) => {
    const P = fig.plane(145, 140, 50, 2);
    const draw = () => { fig.clear(); P.drag('z', 'z', z, { ok: box(1.5), flat: true }, (w) => { z = w; draw(); }); };
    draw();
  });
  for (const w of [WIDE, 640, 330]) {
    const { scene, unit } = layout(drawn, w), at = unit('z', scene.dots[0].p);
    assert.ok(Math.hypot(at[0] - z[0], at[1] - z[1]) < 1e-9);
  }
  drawn.handles.get('z').go([-0.6, 1.4]);
  assert.deepEqual(z, [-0.5, 0]);
  drawn.handles.get('z').go([3, 0]);
  assert.deepEqual(z, [-0.5, 0]);
  drawn.handles.get('z').by([1, 0]);
  assert.deepEqual(z, [0, 0]);
});

test('classical mechanics: the equations behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), h = 1e-5;
  for (const t of [0.3, 2, 5]) { const at = (s) => springState([1, -0.5], s), [q, p] = at(t); near((at(t + h)[0] - at(t - h)[0]) / (2 * h), p); near((at(t + h)[1] - at(t - h)[1]) / (2 * h), -q); }
  // The momentum is the slope of L, every listed velocity has it, and dH/dp is the velocity.
  for (const k in LAGRANGE) for (const v of [-1.5, -0.25, 0.5, 1.25]) { const { L, p, all } = LAGRANGE[k]; near((L(v + h) - L(v - h)) / (2 * h), p(v)); for (const w of all(p(v))) near(p(w), p(v)); near((energyOf(k, v + h) - energyOf(k, v - h)) / (p(v + h) - p(v - h)), v, 1e-4); }
  assert.equal(LAGRANGE.pits.all(0.2).length, 3); assert.equal(LAGRANGE.pits.all(0.5).length, 1);
  for (const q of [-1.2, 0.4]) near(pitsField([q, 0])[1], -(pits(q + h) - pits(q - h)) / (2 * h));
  // The first rule multiplies q² + p² by 1 + h² in each step; the second one keeps areas and q² + p² − hqp.
  for (const s of [0.05, 0.5, 1]) { const size = ([q, p]) => q * q + p * p; near(size(eulerWalk('old', s)[100]) / (1 + s * s) ** 100, 1); for (const [q, p] of eulerWalk('new', s)) near(q * q + p * p - s * q * p, 1); const a = eulerStep('new', [1, 0], s), b = eulerStep('new', [0, 1], s); near(a[0] * b[1] - a[1] * b[0], 1); }
  // The action of a broken line against a sum over many small pieces.
  for (const k of ['ball', 'spring']) { const v = [0, 1, 0.5, 2, 0], n = 4000; let S = 0; for (let i = 0; i < 4 * n; i++) { const t = (i + 0.5) / n, j = Math.floor(t), q = v[j] + (t - j) * (v[j + 1] - v[j]); S += ((v[j + 1] - v[j]) ** 2 / 2 - (k === 'ball' ? q : q * q / 2)) / n; } const [T, V] = brokenAction(k, v); near(T - V, S, 1e-5); }
  for (const k in MASSES) { const { V, F } = MASSES[k], [a, b] = F(0.7, 1.9); near(a, -(V(0.7 + h, 1.9) - V(0.7 - h, 1.9)) / (2 * h)); near(b, -(V(0.7, 1.9 + h) - V(0.7, 1.9 - h)) / (2 * h)); const e = pairMotion(k, 3).at(-1), E = ([x, y, p, q]) => (p * p + q * q) / 2 + V(x, y); near(E(e), E([1, 3, 0.5, 0]), 1e-5); assert.equal(Math.abs(e[2] + e[3] - 0.5) < 1e-9, k === 'inner'); }
  // The time of one round is the derivative of the area. For the pendulum it is 2π/AGM(1, √(1 − E/2)).
  for (const k of ['spring', 'steep', 'pendulum']) for (const E of [0.25, 1, 1.75]) near((roundTrip(k, E + 1e-3).A - roundTrip(k, E - 1e-3).A) / 2e-3, roundTrip(k, E).T, 1e-3);
  let a = 1, b = Math.sqrt(1 - 1.5 / 2); for (let i = 0; i < 20; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; near(roundTrip('pendulum', 1.5).T, (2 * Math.PI) / a, 1e-3); near(roundTrip('spring', 0.8).T, 2 * Math.PI, 1e-6);
  assert.deepEqual(kicked(0, [0.2, 0.3], 2).at(-1).map((x) => +x.toFixed(9)), [0.8, 0.3]);
  // The formula for 1/r solves u'' + u = 1/v² + 2cu/v², and the body starts at the distance 1.
  for (const [k, v] of [['newton', 1.25], ['extra', 1], ['extra', 1.5]]) { const { P, c } = centralPath(k, v), u = (x) => 1 / P + (1 - 1 / P) * Math.cos(c * x), x = 0.8, d = 1e-3; near(u(0), 1); near((u(x + d) - 2 * u(x) + u(x - d)) / d ** 2 + u(x), (1 + (k === 'extra' ? 2 * EXTRA * u(x) : 0)) / v ** 2, 1e-5); }
});

test('combinatorial optimization: the numbers behind each figure', () => {
assert.equal(cornersOf(SHAPE).length, 5); assert.equal(bestValue(SHAPE, [2, 1]), 7);
  // The best plan and the best prices have the same value, and no plan is above any price.
  assert.equal(bestValue(MAKE, [3, 2]), 10); const G = Array.from({ length: 81 }, (_, i) => [(i % 9) / 2, Math.floor(i / 9) / 2]), X = G.filter((z) => allowed(MAKE, z)), Y = G.filter((z) => allowed(PRICE, z)); assert.equal(Math.min(...Y.map(offer)), 10); for (const x of X) for (const y of Y) assert.ok(income(x) <= offer(y));
  // All flows with whole numbers: the largest is the smallest cut.
  let most = 0; for (let i = 0; i < 4 ** 5; i++) { const f = NET.map((_, k) => Math.floor(i / 4 ** k) % 4); if (f.every((x, k) => x <= NET[k][2]) && f[0] === f[2] + f[3] && f[1] + f[2] === f[4]) most = Math.max(most, flowValue(f)); }
  assert.equal(most, 4); assert.equal(Math.min(...[['s'], ['s', 'a'], ['s', 'b'], ['s', 'a', 'b']].map(cutSize)), 4); for (const p of ['sat', 'sbt', 'sabt']) assert.equal(sendUnit([3, 0, 2, 1, 2], p), null); assert.deepEqual(sendUnit([3, 0, 2, 1, 2], 'sbat'), [3, 1, 1, 2, 2]);
  // The largest matching has as many edges as the smallest cover has vertices.
  const subsets = (A) => Array.from({ length: 2 ** A.length }, (_, i) => A.filter((_, k) => (i >> k) & 1)); assert.equal(Math.max(...subsets(JOBS).filter(isMatching).map((M) => M.length)), 3); assert.equal(Math.min(...subsets(['L1', 'L2', 'L3', 'L4', 'R1', 'R2', 'R3', 'R4']).filter((C) => !openEdges(C).length).map((C) => C.length)), 3);
  for (let p = 1; p <= 5; p++) for (let q = 0; q <= 4; q++) { assert.ok(cornersOf(SYSTEM.good([p, q])).every(isWhole)); assert.equal(cornersOf(SYSTEM.bad([p, q])).every(isWhole), q >= p || (p + q) % 2 === 0); }
  // Weights on the vertices: the smallest sum is 5/2, with whole numbers 3.
  const W = Array.from({ length: 3 ** 5 }, (_, i) => Object.fromEntries([...'ABCDE'].map((k, j) => [k, (Math.floor(i / 3 ** j) % 3) / 2]))).filter((w) => !shortEdges(w).length), sum = (w) => Object.values(w).reduce((s, x) => s + x, 0); assert.equal(TOWNS.length, 5); assert.equal(Math.min(...W.map(sum)), 2.5); assert.equal(Math.min(...W.filter((w) => Object.values(w).every(Number.isInteger)).map(sum)), 3);
  let least = 1; for (let i = 1; i <= 100000; i++) { const t = (i * Math.PI) / 100000; least = Math.min(least, chance(t) / counted(t)); } assert.ok(Math.abs(least - 0.8785672) < 1e-6);
});

test('special relativity: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The arrivals of the light are at the ends of the carriage, and the lamp at a = v makes them simultaneous.
  for (const [a, v] of [[0, 0.3], [0.5, 0.5], [-0.4, 0.2]]) { const [r, l] = lampHits(a, v); near(a + r, 1 + v * r); near(a - l, -1 + v * l); } near(...lampHits(0.6, 0.6));
  for (const v of [-0.8, 0.3, 0.6]) for (const z of [[2, 1], [1, 2], [-3, 5]]) { near(intervalOf(lorentzBoost(v, z)), intervalOf(z)); const back = lorentzBoost(-v, lorentzBoost(v, z)); near(back[0], z[0]); near(back[1], z[1]); }
  for (const [u, v] of [[0.5, 0.5], [0.3, 0.8]]) { const a = lorentzBoost(u, lorentzBoost(v, [2, 1])), b = lorentzBoost(addSpeeds(u, v), [2, 1]); near(a[0], b[0]); near(a[1], b[1]); }
  // The matrices preserve the form diag(−1, 1, 1); two boosts at a right angle leave the known angle; the order does not change the speed.
  const eta = [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], flip = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  for (const w of [[0.6, 0], [0.2, -0.8]]) matrixTimes(flip(boostMatrix(w)), matrixTimes(eta, boostMatrix(w))).forEach((r, i) => r.forEach((x, j) => near(x, eta[i][j])));
  for (const [a, b] of [[0.6, 0.8], [0.2, 0.4]]) { const g = lorentzFactor(a), h = lorentzFactor(b), { w, turn } = boostChain([a, 0], [0, b]), o = boostChain([0, b], [a, 0]).w; near(Math.cos(turn), (g + h) / (1 + g * h)); near(Math.hypot(...w), Math.hypot(...o)); } near(boostChain([0.2, 0.4], [-0.4, -0.8]).turn, 0);
  near(twinYears([3, 5]), 8); near(twinYears([0, 4]), 10);
  // The events "left end enters" and "right end leaves" have the same coordinates after a boost.
  { const v = 0.8, g = lorentzFactor(v), P = rodPlaces('ground', v, 0); near(P.rod[1] - P.rod[0], 5 / g); near(rodPlaces('rod', v, 0).shed[1], 1.5 / g); const enter = (from, sign) => { let lo = -20, hi = 20; const f = (t) => { const { shed, rod } = rodPlaces(from, v, t); return sign < 0 ? rod[0] - shed[0] : rod[1] - shed[1]; }; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return lo; }; for (const s of [-1, 1]) { const t = enter('ground', s), z = lorentzBoost(v, [s * 1.5, t]); near(z[1], enter('rod', s), 1e-6); near(z[0], s * 2.5, 1e-6); } }
  near(pairMass(0.75, -0.75), 2.5); near(pairMass(1, 1), 2); near(shellEnergy(0.75), 1.25);
  // The answer has the speed −u in the frame of the friend.
  for (const [u, v] of [[2, 0.8], [3, 0.8], [1, 0.4]]) { const { at, back } = answerBack(u, v), p = lorentzBoost(v, at), q = lorentzBoost(v, [0, back]); near(at[0], u * at[1]); near(at[0], 1 + v * at[1]); near((q[0] - p[0]) / (q[1] - p[1]), -u, 1e-6); } near(answerBack(2, 0.8).back, 0); assert.ok(answerBack(3, 0.8).back < 0);
});

test('Schrödinger equation: the numbers behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), sum = (f, a, b, n = 4000) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h) * h; return s; };
  // The packet solves iψ_t = −ψ'' and has the area 1, the middle 2kt and the width of the formula.
  { const [s, k, t] = [0.75, 1.5, 0.5], h = 1e-3; for (const x of [0, 1.2, 2.5]) { const D = (i) => (freePacket(s, k, t + h, x)[i] - freePacket(s, k, t - h, x)[i]) / (2 * h), Q = (i) => (freePacket(s, k, t, x + h)[i] - 2 * freePacket(s, k, t, x)[i] + freePacket(s, k, t, x - h)[i]) / (h * h); near(D(0), -Q(1), 1e-3); near(D(1), Q(0), 1e-3); } const d = (x) => { const [a, b] = freePacket(s, k, t, x); return a * a + b * b; }; near(sum(d, -20, 25), 1); near(sum((x) => x * d(x), -20, 25), 2 * k * t); near(Math.sqrt(sum((x) => (x - 2 * k * t) ** 2 * d(x), -20, 25)), packetWidth(s, t)); }
  near(boxLeft([1, 2], 0), 0.5 + 4 / (3 * Math.PI)); near(boxLeft([1, 2], Math.PI / 3), 0.5 - 4 / (3 * Math.PI)); near(boxLeft([1, 3], 0.7), 0.5); near(boxDensity([1, 3], Math.PI / 4, 1), boxDensity([1, 3], 0, 1));
  for (const [E, z] of [[1, 0], [3, 1], [5, 2], [7, 3]]) { const zs = shootRight(E); assert.ok(Math.abs(zs[1000][1]) < 0.01); assert.equal(shootZeros(zs), z); } assert.ok(shootRight(0.75)[1000][1] > 10); assert.ok(shootRight(1.25)[1000][1] < -10); assert.ok(shootRight(4)[1000][1] > 10);
  for (let n = 0; n < 6; n++) { near(sum((x) => oscillatorState(n, x) ** 2, -9, 9), 1); near(sum((x) => oscillatorState(n, x) * oscillatorState(n + 1, x) * x, -9, 9), Math.sqrt((n + 1) / 2)); }
  for (const [n, l] of [[1, 0], [2, 0], [3, 1], [4, 1], [4, 3]]) { const f = (r) => atomRadial(n, l, r), h = 1e-3; near(sum((r) => f(r) ** 2, 0, 120), 1, 1e-4); near(sum((r) => r * f(r) ** 2, 0, 120), atomDistance(n, l), 1e-2); for (const r of [1, 4.5]) near(-(f(r + h) - 2 * f(r) + f(r - h)) / (h * h) + ((l * (l + 1)) / (r * r) - 2 / r) * f(r), -f(r) / (n * n), 1e-4); }
  // At both ends of the wall the values and the slopes fit, also with different speeds; R + T = 1; the closed formula.
  for (const [E, a, U] of [[2, 1, 0], [3, 0.2, 2], [4, 1, 0], [8, 1.6, 0], [1, 0.5, 2]]) { const f = wallScatter(E, a, U), h = 1e-5; near(f.R + f.T, 1); for (const x of [0, a]) for (const i of [0, 1]) { const g = (y) => f.wave(y)[i]; near(g(x + 1e-9), g(x - 1e-9)); near((g(x + 2 * h) - g(x + h)) / h, (g(x - h) - g(x - 2 * h)) / h, 1e-2); } }
  near(wallScatter(2, 1, 0).T, 1 / (1 + (16 * Math.sinh(Math.SQRT2) ** 2) / 16)); near(wallScatter(4 + Math.PI ** 2, 1, 0).T, 1); { const k = Math.sqrt(3); near(wallScatter(3, 0, 2).tt, (2 * k / (k + 1)) ** 2); }
  { const z = pathChain(1, 30, 0.002).at(-1); near(Math.hypot(...z), allPaths(1), 0.04); let m = 0; for (let a = 0.02; a < 5; a += 0.02) m = Math.max(m, Math.hypot(...pathChain(1, a).at(-1))); near(m / allPaths(1), 1.342, 0.001); }
});

test('Markov decision processes: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), policies = ['run', 'rest'].flatMap((g) => ['run', 'repair'].map((w) => ({ g, w })));
  // The values satisfy the linear equations, for every policy, factor and cost.
  for (const p of policies) for (const y of [0, 0.3, 0.5, 0.95]) for (const d of [1, 5, 12]) { const V = policyValues(p, y, d); near(actionWorth('g', p.g, V, y, d), V.g); near(actionWorth('w', p.w, V, y, d), V.w); near(actionWorth('b', 'repair', V, y, d), V.b); }
  assert.deepEqual(policyValues({ g: 'run', w: 'repair' }, 0.5), { g: 6, w: 2, b: -2 }); near(policyValues({ g: 'run', w: 'run' }, 0.5).w, 2);
  // The best of the four policies solves the equation with the maximum; the switch is at one half.
  for (const y of [0.2, 0.45, 0.55, 0.9]) { const V = bestValues(y), W = bestStep(V, y); for (const k of 'gwb') near(V[k], W[k]); for (const p of policies) for (const k of 'gwb') assert.ok(policyValues(p, y)[k] <= V[k] + 1e-9); let q = policies[1]; for (let i = 0; i < 5; i++) q = improvePolicy(q, y); assert.equal(q.w, y > 0.5 ? 'repair' : 'run'); assert.equal(q.g, 'run'); }
  { const F = (d) => policyValues({ g: 'run', w: 'repair' }, 0.4, d).w - policyValues({ g: 'run', w: 'run' }, 0.4, d).w; assert.ok(F(7) < 0 && F(8) > 0); }
  for (const [y, c] of [[0.9, 0], [0.9, 30], [0.5, 0], [0.5, 30]]) { const e = stepErrors(y, c, 20); e.forEach((v, k) => { assert.ok(v <= y ** k * e[0] + 1e-9); if (k) assert.ok(v <= y * e[k - 1] + 1e-9); }); } near(stepErrors(0.9, 0, 1)[1], 0.9 * stepErrors(0.9, 0, 1)[0]); assert.ok(stepErrors(0.9, 0, 20)[14] > 5 && stepErrors(0.9, 0, 20)[15] < 5);
  // The averages in the long run.
  near(0.0001 * policyValues({ g: 'run', w: 'repair' }, 0.9999).w, 7 / 3, 1e-3); near(0.0001 * policyValues({ g: 'run', w: 'run' }, 0.9999).w, 7 / 5, 1e-3);
});

test('Klein-Gordon equation: the numbers behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  assert.equal(waveOmega(3, 4), 5); for (const [v, w, k] of [[0.5, Math.sqrt(3), 0], [0.8, 2, -1]]) { const z = waveSeen(2, 1, v); near(z[0], w); near(z[1], k); }
  // The packet solves φ_tt = φ_xx − 9φ, starts as exp(−x²/4 + ikx), and its middle moves about with k/ω.
  { const h = 1e-3, [k, t] = [4, 1.5]; for (const x of [0, 1.3]) for (const i of [0, 1]) { const f = (s, y) => fieldBundle(k, 3, s, y)[i], c = f(t, x); near((f(t + h, x) - 2 * c + f(t - h, x)) / (h * h), (f(t, x + h) - 2 * c + f(t, x - h)) / (h * h) - 9 * c, 1e-3); } near(fieldBundle(4, 3, 0, 1)[0], Math.exp(-0.25) * Math.cos(4), 1e-3); let a = 0, b = 0; for (let x = -10; x < 20; x += 0.02) { const s = Math.hypot(...fieldBundle(4, 3, 5, x)) ** 2; a += s; b += s * x; } near(b / a, 4, 0.12); }
  for (const r of [-2, 0, 0.6, 1]) { const [a, b] = turnParts(r); near(a + b, 1); near(a - b, r); near(a * a - b * b, r); }
  // The density is i(φ̄φ_t − φφ̄_t)/2 = −Im(φ̄φ_t).
  for (const [b, w] of [[0.5, 4], [0.7, -4]]) { const [x, t] = [0.4, 0.9], K = Math.sqrt(15), p = K * x - w * t, re = Math.cos(t) + b * Math.cos(p), im = -Math.sin(t) + b * Math.sin(p), dr = -Math.sin(t) + w * b * Math.sin(p), di = -Math.cos(t) - w * b * Math.cos(p); near(fieldCharge(b, w, x, t), -(re * di - im * dr)); }
  near(Math.min(...Array.from({ length: 4000 }, (_, i) => fieldCharge(0.625, 4, i / 1000, 0))), (1 - 0.625) * (1 - 2.5), 1e-3);
});

test('Statistical mechanics: the numbers behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  near(Math.exp(logWays(3, 2)), 6); { let s = 0, m = 0; for (let q = 0; q <= 20; q++) { const w = Math.exp(sharedWays(1, q)); s += w; if (w > Math.exp(sharedWays(1, m))) m = q; } near(s / Math.exp(logWays(20, 20)), 1, 1e-9); assert.equal(m, 8); } assert.ok(sharedWays(100, 1000) - sharedWays(100, 800) < Math.log(1e-6));
  near(upperLevel(4, 1 / Math.log(4)), 0.5); near(stateEntropy([0.25, 0.25, 0.25, 0.25]), Math.log(4));
  for (const x of [0.25, 1, 2.5]) { const y = Math.exp(-x); let a = 0, b = 0; for (let n = 0; n < 200; n++) { a += y ** n; b += n * y ** n; } near(b / a, stateFilled('bose', x)); near(particleCounts('bose', x)[2], (y * y) / a); near(particleCounts('fermi', x)[1], stateFilled('fermi', x)); near(particleCounts('few', x)[1], stateFilled('few', x) * Math.exp(-stateFilled('few', x))); }
  // A 3 × 3 torus is too small for a check, so compare the simulation far from the critical point with the exact mean.
  near(isingSquare(1.5, false).reduce((a, b) => a + b, 0) / 576, isingMean(1.5), 0.02); near(isingMean(2), 0.9113, 1e-3); assert.equal(isingMean(2.3), 0);
  assert.equal(fieldMeans(0.5, 0.2).length, 3); assert.equal(fieldMeans(0.5, 0.3).length, 1); assert.equal(fieldMeans(1, 0).length, 1); for (const m of fieldMeans(0.7, 0.05)) near(Math.tanh((m + 0.05) / 0.7), m);
  near(Math.tanh(coarserCoupling(1, 0.8)), Math.tanh(0.8) ** 2); { let a = 0.1, b = 1; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (coarserCoupling(2, c) < c) a = c; else b = c; } near(a, 0.3047, 1e-3); near(2 * Math.tanh(4 * a), 1.68, 1e-2); near(Math.LN2 / Math.log(2 * Math.tanh(4 * a)), 1.34, 1e-2); }
  // The tops of the distribution come near the solutions of the equation, and the variance is T times the answer.
  { const z = crowdMeans(2000, 0.8, 0), top = z.reduce((a, b) => (b[1] > a[1] ? b : a))[0]; near(Math.abs(top), fieldMeans(0.8, 0)[2], 2e-3); const M = (h) => { let a = 0, b = 0, c = 0; for (const [m, y] of crowdMeans(100, 1.5, h)) { a += y; b += y * 100 * m; c += y * 1e4 * m * m; } return [b / a, c / a - (b / a) ** 2]; }; near((M(0.051)[0] - M(0.049)[0]) / 0.002, M(0.05)[1] / 1.5, 1e-2); }
});

test('Three-body problem: the numbers behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), run = (f, x, t, n) => { const h = t / n, go = (a, b, k) => a.map((y, i) => y + k * b[i]); for (let i = 0; i < n; i++) { const a = f(x), b = f(go(x, a, h / 2)), c = f(go(x, b, h / 2)), d = f(go(x, c, h)); x = x.map((y, j) => y + (h * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6); } return x; };
  // A changed triangle has close meetings: the energy must stay the same through them.
  { const a = knownDance('triangle', 0.01), z = danceRun(a, danceRound.triangle); assert.equal(z.length, 49); for (const x of z) { near(trioEnergy(x), trioEnergy(a), 1e-5); near(trioSpin(x), trioSpin(a), 1e-6); } }
  // Both dances come back after a round, keep energy and turning, and in the eight each body takes the next place after a third.
  for (const k of ['eight', 'triangle']) { const a = knownDance(k, 0), b = run(trioPull, a, danceRound[k], 4000); a.forEach((x, i) => near(b[i], x, 1e-4)); near(trioEnergy(b), trioEnergy(a)); near(trioSpin(b), trioSpin(a)); } near(trioSpin(knownDance('eight', 0)), 0); near(trioEnergy(knownDance('triangle', 0)), -1.5);
  { const a = knownDance('eight', 0), b = run(trioPull, a, danceRound.eight / 3, 2000); for (const i of [0, 2, 4]) assert.ok([0, 2, 4].some((j) => j !== i && Math.hypot(b[i] - a[j], b[i + 1] - a[j + 1]) < 1e-4)); }
  // With short steps the energy stays, also when bodies come close, and shorter steps give the same places.
  { const x = [-1, 0, 1, 0, 0.5, 1.5, 0, -0.5, 0, 0.5, 0, 0], a = trioFly(x, 0.01, 8), b = trioFly(x, 0.005, 8), c = trioFly(x, 0.3, 8), e = trioEnergy(x), l = (z) => z[z.length - 1]; near(trioEnergy(l(a)), e, 1e-3); assert.ok(Math.abs(trioEnergy(l(c)) - e) > 1); l(a).slice(0, 6).forEach((v, i) => near(v, l(b)[i], 0.01)); }
  // The points of rest, the constant of Jacobi, and the border of stability of the triangle.
  for (const m of [0.012, 0.1]) { const h = 1e-5, g = (x, y) => [(framePotential(m, [x + h, y]) - framePotential(m, [x - h, y])) / (2 * h), (framePotential(m, [x, y + h]) - framePotential(m, [x, y - h])) / (2 * h)]; for (const z of [...eulerPoints(m).map((x) => [x, 0]), [0.5 - m, Math.sqrt(3) / 2]]) for (const d of g(...z)) near(d, 0, 1e-5); const p = frameDrop(m, [0.6, 0.6], 6); for (const [x, y, a, b] of p) near((a * a + b * b) / 2 + framePotential(m, [x, y]), framePotential(m, [0.6, 0.6]), 2e-3); }
  // The map keeps areas, its mirror is its inverse, and crossings appear only after the first loop.
  { const k = 1.5, z = [0.3, 0.7], [a, b] = tangleStep(k, z), [c, d] = tangleStep(k, [b, a]); near(c, z[1]); near(d, z[0]); for (const [n, c0] of [[6, 0], [7, 1], [9, 9]]) { const y = tangleCurve(k, n); assert.equal(crossings(y, y.map(([u, v]) => [v, u])), c0); assert.equal(crossings(y, y, true), 0); } }
  near(gapStrength((Math.sqrt(5) - 1) / 2), 0.381966); near(gapStrength(0.4), 0); assert.ok(gapsRest(0.025) > 1 - 2.74 * 0.025); assert.ok(gapsRest(0.025) < 0.94);
  // At rest at the second point nothing moves, and small errors grow with the exponent sqrt(1 + 2 sqrt 7).
  for (const v of hillMotion([hillPoint, 0, 0, 0])) near(v, 0); { const l = Math.sqrt(1 + 2 * Math.sqrt(7)); near(l ** 4 - 2 * l * l - 27, 0); near(58.13 / l, 23.2, 0.1); }
});

test('Dirac equation: the numbers behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // H has the square k² + m², and the two vectors belong to the frequencies 5 and −5.
  for (const k of [0, 1.5, 4]) for (const u of [[1, 0], [0.5, -2]]) spinorApply(k, spinorApply(k, u)).forEach((v, i) => near(v, (k * k + spinorMass ** 2) * u[i])); for (const w of [5, -5]) { const u = spinorVector(w); near(Math.hypot(...u), 1); spinorApply(4, u).forEach((v, i) => near(v, w * u[i])); }
  // The rule for two letters agrees with the real 4 × 4 matrices.
  { const c = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], O = [0, 0], E = [1, 0], P = { 1: [[E, O], [O, E]], X: [[O, E], [E, O]], Y: [[O, [0, -1]], [[0, 1], O]], Z: [[E, O], [O, [-1, 0]]] }, big = (s) => [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => c(P[s[0]][i >> 1][j >> 1], P[s[1]][i & 1][j & 1]))), mul = (a, b) => a.map((r) => b[0].map((_, j) => r.reduce((t, v, l) => { const z = c(v, b[l][j]); return [t[0] + z[0], t[1] + z[1]]; }, O))), all = [...'1XYZ'].flatMap((a) => [...'1XYZ'].map((b) => a + b));
    for (const a of all) { mul(big(a), big(a)).forEach((r, i) => r.forEach((v, j) => near(Math.hypot(v[0] - (i === j ? 1 : 0), v[1]), 0))); for (const b of all) { const s = lettersCommute(a, b) ? 1 : -1, y = mul(big(b), big(a)); mul(big(a), big(b)).forEach((r, i) => r.forEach((v, j) => near(Math.hypot(v[0] - s * y[i][j][0], v[1] - s * y[i][j][1]), 0))); } }
    const F = ['XX', 'XY', 'XZ', 'Z1', 'Y1']; for (const a of F) for (const b of F) assert.equal(lettersCommute(a, b), a === b); let most = 0; const grow = (S, i) => { most = Math.max(most, S.length); for (let j = i; j < 16; j++) if (S.every((s) => !lettersCommute(s, all[j]))) grow([...S, all[j]], j + 1); }; grow([], 0); assert.equal(most, 5); }
  // The current stays between −ρ and ρ, one wave alone has the speed k/ω, and the pair of levels for g = 2.
  for (const w of [5, -5]) for (const b of [0, 0.75, 1.5]) for (let x = 0; x < 1.6; x += 0.1) { const [r, j] = spinorFlow(w, b, x); assert.ok(r > 0 && Math.abs(j) <= r + 1e-12); } { const [r, j] = spinorFlow(5, 1e6, 0.3); near(j / r, 0.8, 1e-5); }
  near(seaEnergy(4), 5); for (const n of [0, 1, 4]) near(spinLevel(1.5, 2, 1, n + 1), spinLevel(1.5, 2, -1, n)); near(spinLevel(3, 2, 1, 0), 0);
});

test('General relativity: the numbers behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The tide 1/10 sideways and 2/10 upwards for small distances and times, and the energy of a falling ball.
  { const A = fallTo([0, 0]), S = fallTo([0.01, 0]), U = fallTo([0, 0.01]), i = 8, t = 0.2; near((S[i][0] / 0.01 - 1) / (t * t / 2), -0.1, 1e-3); near(((U[i][1] - A[i][1]) / 0.01 - 1) / (t * t / 2), 0.2, 2e-3); const [x, y, a, b] = A.at(-1); near((a * a + b * b) / 2 - 100 / Math.hypot(x, y + 10), -10, 1e-6); }
  // Light away from the hole: r + 2 ln|r − 2| ·2 grows with s, and inside every ship ends at r = 0.
  { const zs = holeVoyage(3, 1), F = (r) => r + 4 * Math.log(Math.abs(r - 2)); for (const [r, s] of zs) near(F(r) - F(3), s, 2e-3); for (const r of [0.5, 1, 1.75]) for (const p of [0, 0.5, 1]) assert.equal(holeVoyage(r, p).at(-1)[0], 0); near(holeVoyage(4, 0.75).at(-1)[0], 4); assert.equal(outwardLight(2), 0); }
  // The limits of the angular speed are the zeros of h, and both are positive in the ergosphere.
  for (const a of [0.3, 0.9]) for (const r of [2, 1.96, 3, 5]) { const b = holeSpins(a, r); for (const w of b) near(1 - 2 / r + (4 * a * w) / r - (r * r + a * a + (2 * a * a) / r) * w * w, 0, 1e-9); assert.ok(r < 2 ? b[0] > 0 : b[0] <= 1e-12); } assert.equal(holeSpins(0.9, 1.1), null);
  // Known ages: 2/3 with matter alone, 0.964 for our universe, and the end of a universe with much matter.
  near(worldHistory(1, 0).age, 2 / 3, 1e-3); near(worldHistory(0.3, 0.7).age, 0.9641, 1e-3); near(worldHistory(0, 0).age, 1, 2e-3); assert.equal(worldHistory(0, 1).age, Infinity); { const { age, end, zs } = worldHistory(2, 0); near(age + end, 2 * Math.PI, 5e-3); near(Math.max(...zs.map((z) => z[1])), 2, 1e-3); }
  for (let m = 0; m <= 20; m++) for (let l = 0; l <= 10; l++) assert.equal(worldHistory(m / 10, l / 10).age === Infinity, m === 0 && l === 10, `${m} ${l}`); for (let m = 0; m <= 20; m++) assert.equal(worldHistory(m / 10, 0).end < Infinity, m > 10);
  near(waveRing(0.3, 0.3).turn, 22.5); near(waveRing(0, 0.4).turn, 45); near(waveRing(0.3, 0.4).size, 0.25);
});

test('Optimal control: the numbers behind each figure', () => {
const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The car reaches the mark exactly if |x + 3v| ≤ 3, and from rest it can stop there only from |x| ≤ 2.
  for (let x = -8; x <= 8; x++) for (let v = -4; v <= 4; v++) { assert.equal(carReach([x, v]) > 0, Math.abs(x + 3 * v) <= 3); if (!v) assert.equal(carReach([x, 0]) === 2, Math.abs(x) <= 2); } assert.deepEqual(driveCar([-2, 0], [1, 0, -1]).at(-1), [0, 0]);
  // The formula for the cost of a path agrees with the integral.
  for (const [e, b, s] of [[0.65, 0, 0], [0.3, 0.4, 4], [1, -0.5, 1]]) { let J = (s * e * e) / 2; const N = 4000; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, h = 1e-4; J += (pathBend(e, b, t) ** 2 + ((pathBend(e, b, t + h) - pathBend(e, b, t - h)) / (2 * h)) ** 2) / (2 * N); } near(J, pathToll(e, b, s), 1e-5); }
  // Parking: the known times, and no start on a grid is faster than the bound for a rest at 0.
  near(parkCar([-4, 0], 1, 2).stop, 0); near(parkCar([-4, 0], 1, 2).time, 4); near(parkCar([-0.5, -1], 1, 2).stop, 0); near(parkCar([-0.5, -1], 1, 2).time, 3); assert.equal(parkCar([0, 1], 1, 0).time, 1); assert.equal(parkCar([0, 1], -1, 0).stop, null);
  // The best gain: no other one on a fine grid is cheaper, and the cost agrees with r·k.
  for (const [r, k] of [[0.2, 5], [1, 3], [2.4, 2.5]]) { near(bestGain(r), k); near(gainBill(k, r), r * k); for (let q = 1.05; q < 9; q += 0.05) assert.ok(gainBill(q, r) >= gainBill(k, r) - 1e-12); }
  // The road: the values from the end agree with all ways, and the greedy way costs 9.
  { let low = Infinity; const walk = (c, r, s) => { if (c === 3) { low = Math.min(low, s); return; } for (const q of [r - 1, r, r + 1]) if (q >= 0 && q < 3) walk(c + 1, q, s + roadCells[c + 1][q]); }; for (let r = 0; r < 3; r++) walk(0, r, roadCells[0][r]); assert.equal(low, 7); assert.equal(Math.min(...[0, 1, 2].map((r) => roadCells[0][r] + roadRest(0, r))), 7); let r = 0, s = 1; for (let c = 1; c < 4; c++) { r = [r - 1, r, r + 1].filter((q) => q >= 0 && q < 3).sort((a, b) => roadCells[c][a] - roadCells[c][b])[0]; s += roadCells[c][r]; } assert.equal(s, 9); }
  // The die: the chances add up to 1, and the best rules have the means 4.25 and 14/3.
  { let two = 0, three = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { near(diceChances(3, a, b).reduce((x, y) => x + y), 1); two = Math.max(two, diceMean(diceChances(2, a, b))); three = Math.max(three, diceMean(diceChances(3, a, b))); } near(two, 4.25); near(three, 14 / 3); near(diceMean(diceChances(3, 5, 4)), 14 / 3); }
});

test('Game theory: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // Every order of striking out ends in row 2 with column B, the only cell of best answers.
  { const ends = new Set(), go = (G) => { const next = [...'123ABC'].filter((k) => !G.includes(k) && gameWorse(G, k)); if (!next.length) ends.add([...'123ABC'].filter((k) => !G.includes(k)).join('')); for (const k of next) go([...G, k]); }; go([]); assert.deepEqual([...ends], ['2B']); const best = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (gameTable.every((r) => r[j][0] <= gameTable[i][j][0]) && gameTable[i].every((c) => c[1] <= gameTable[i][j][1])) best.push([i, j]); assert.deepEqual(best, [[1, 1]]); }
  // The equilibria of the three games on the grid of tenths.
  { const find = (g) => { const out = []; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) if (gameRegret(g, i / 10, j / 10).every((x) => x < 1e-9)) out.push([i, j]); return out; }; assert.deepEqual(find('date'), [[0, 0], [6, 4], [10, 10]]); assert.deepEqual(find('coins'), [[5, 5]]); assert.deepEqual(find('crime'), [[0, 0]]); near(gamePay(gameSquare.date[0], 0.6, 0.4), 1.2); near(gamePay(gameSquare.date[1], 0.6, 0.4), 1.2); }
  // The penalty: the best floor and the best roof are 67.
  { const xs = Array.from({ length: 1001 }, (_, i) => i / 1000); near(Math.max(...xs.map(kickFloor)), 67); near(Math.min(...xs.map(kickRoof)), 67); near(kickFloor(0.4), 67); near(kickRoof(0.3), 67); assert.equal(kickFloor(1), gameKick[0]); assert.equal(kickRoof(0), gameKick[1]); }
  gameShapley(gameGroups.band).forEach((x, i) => near(x, [5, 4, 3][i])); gameShapley(gameGroups.gloves).forEach((x, i) => near(x, [2, 2, 8][i])); gameShapley(gameGroups.vote).forEach((x) => near(x, 4));
  // Which splits in whole coins no group wants to leave: several, one and none.
  { const core = (g) => { let n = 0; const v = gameGroups[g]; for (let a = 0; a <= 12; a++) for (let b = 0; a + b <= 12; b++) { const c = 12 - a - b; if ([a, b, c, a + b, a + c, b + c].every((x, i) => x >= v[i])) n++; } return n; }; assert.ok(core('band') > 3); assert.equal(core('gloves'), 1); assert.equal(core('vote'), 0); }
  for (let b = 0; b <= 10; b++) for (let r = 0; r <= 10; r++) assert.ok(bidGain('second', b, r) <= bidGain('second', 6, r)); assert.equal(bidGain('own', 4, 3), 2);
});

test('quantum field theory: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The string obeys the wave equation, and each wave keeps its energy.
  { const h = 1e-3, f = (t, x) => stringHeight(1, 0.7, t, x); for (const [t, x] of [[0.3, 1], [2, 4]]) near((f(t + h, x) + f(t - h, x) - f(t, x + h) - f(t, x - h)) / h ** 2, 0, 1e-4); for (const t of [0, 0.4, 2]) { near(waveEnergy(1.5, 1, t).reduce((a, b) => a + b), 1.125); near(waveEnergy(1, 3, t).reduce((a, b) => a + b), 4.5); } for (let i = 0; i < 9; i++) near(f(Math.PI / 2, i), 0); }
  // The lowest energies of three particles, and the energy is always at least the length of (N m, P).
  assert.deepEqual(fockEnergies, [15, 13, 12, 13, 15]); { const low = [Infinity, Infinity]; for (let c = 1; c < 5 ** 5; c++) { const n = [0, 1, 2, 3, 4].map((i) => Math.floor(c / 5 ** i) % 5), { N, E, P } = fockTotal(n); assert.ok(E >= Math.hypot(12 * N, P) - 1e-9 && E > Math.abs(P)); if (N === 3) { low[0] = Math.min(low[0], E); if (Math.max(...n) === 1) low[1] = Math.min(low[1], E); } } assert.deepEqual(low, [36, 38]); assert.equal(fockTotal([1, 0, 0, 0, 0]).P, fockMomenta[0]); }
  // The best history, among all with half steps.
  for (const [mm, best] of [[0.5, [5, 4, 5]], [0, [8.5, 8.5, 8.5]]]) { const s = fieldAction([8.5, ...best, 8.5], mm); for (let a = 0; a <= 19; a++) for (let b = 0; b <= 19; b++) for (let c = 0; c <= 19; c++) { const f = [a / 2, b / 2, c / 2]; if (f.some((y, i) => y !== best[i])) assert.ok(fieldAction([8.5, ...f, 8.5], mm) > s); } }
  // The matrix of the chain and its inverse, and the terms with pairs.
  { const r = 0.5, G = (n) => r ** Math.abs(n) / (1 / r - r); for (let n = -3; n <= 3; n++) near(2.5 * G(n) - G(n - 1) - G(n + 1), n ? 0 : 1); }
  assert.deepEqual([[4, true], [4, false], [3, true], [3, false], [6, true]].map(([n, f]) => wickPictures(n, f).length), [3, 10, 0, 4, 15]); near(wickPictures(4, true).reduce((s, p) => s + wickTerm(p, 4, 0), 0), 11); near(Math.max(...wickPictures(4, false).map((p) => wickTerm(p, 4, 2))), 16); assert.equal(wickTerm(['12'], 3, 0), 0);
  // Couplings: the two goals can be reached, the third one not. The terms of the series are smallest at n = 7.
  near(runCoupling('up', 0.5, 2, 0), 0.25); near(runCoupling('down', 0.1, 6, 0), 0.25); for (let L = 4; L <= 6; L++) for (let g = 1; g <= 20; g++) assert.ok(runCoupling('up', g / 10, L, 0) < 0.25); assert.equal(runCoupling('down', 1, 3, 0), Infinity); { let t = 1; const T = [1]; for (let n = 0; n < 12; n++) T.push(t *= (0.01 * (4 * n + 1) * (4 * n + 3)) / (n + 1)); assert.equal(T.indexOf(Math.min(...T)), 7); }
  // The loop: a sum of thin shells against the formula.
  { const L = 5, m = 2; let s = 0; for (let i = 0; i < 20000; i++) { const k = ((i + 0.5) * L) / 20000; s += ((2 * Math.PI ** 2 * k ** 3) / (2 * Math.PI) ** 4 / (k * k + m * m) ** 2) * (L / 20000); } near(s, (Math.log(1 + (L * L) / (m * m)) - (L * L) / (L * L + m * m)) / (16 * Math.PI ** 2), 1e-8); }
  assert.equal(higgsCost([1, 2]), 0); assert.equal(higgsCost([2, -1]), 25);
});

test('gauge theory: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // A loop round n cells turns by n steps, under the other rule by none.
  { const L = [[0, 0], [3, 0], [3, 2], [1, 2], [1, 1], [0, 1], [0, 0]], W = [[0, 0]]; for (const [x, y] of L.slice(1)) while (W.at(-1)[0] !== x || W.at(-1)[1] !== y) { const [a, b] = W.at(-1); W.push([a + Math.sign(x - a), b + Math.sign(y - b)]); } assert.equal(carryAlong('curved', W), 5); assert.equal(carryAlong('flat', W), 0); }
  near(turnDefect([0, 1, 0], Math.PI / 2, Math.PI / 2), 120, 1e-6); near(turnDefect([1, 0, 0], 1, 0.7), 0, 1e-5); { const h = 0.01; near((turnDefect([0, 1, 0], h, h) * Math.PI) / 180 / h ** 2, 1, 1e-2); } assert.ok(turnDefect([0, 1, 0], Math.PI / 36, Math.PI / 36) < 0.5 && turnDefect([0, 1, 0], Math.PI / 18, Math.PI / 18) > 0.5);
  // The eight matrices, and what a change of the frames does to the loop.
  { const { i, j, k } = gaugeUnit; assert.equal(gaugeName(quatTimes(i, j)), 'k'); assert.equal(gaugeName(quatTimes(j, i)), '−k'); assert.equal(gaugeName(quatTimes(k, k)), '−1'); let U = gaugeLoop.map((u) => [...u]); assert.equal(gaugeName(gaugeAround(U)), 'i'); for (let n = 0; n < 200; n++) { const c = (n * 7) % 4, h = [i, j, k][(n * 5) % 3], p = gaugeAround(U); U = regauge(U, c, h); assert.deepEqual(gaugeAround(U), c ? p : quatTimes(quatInverse(h), quatTimes(p, h))); assert.equal(gaugeAround(U)[0], 0); assert.ok(U.some((u) => gaugeName(u) !== '1')); } }
  // The action of the fields in dimension four: a sum against the formula.
  for (const p of [1, 2, 3.5]) for (const s of [0.25, 1]) { let a = 0; for (let t = -40; t < 40; t += 0.01) a += knotDensity(p, s, t) * 0.01 * Math.LN2; near(a, knotTotal(p), 1e-6); } for (let p = 1; p <= 8; p++) assert.ok(knotTotal(p / 2) >= 1);
  { const seen = new Set(); for (let n = 0; n < 16; n++) seen.add(ringLinking([0, 1, 2, 3].map((i) => !!((n >> i) & 1)))); assert.deepEqual([...seen].sort((a, b) => a - b), [-2, -1, 0, 1, 2]); assert.equal(ringSigns.reduce((a, b) => a + b), 0); }
  // The area law on a piece of two by two cells, over all signs on the twelve edges.
  { const E = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) E.push(['h', x, y]); for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) E.push(['v', x, y]); const id = (k, x, y) => E.findIndex((e) => e[0] === k && e[1] === x && e[2] === y), cell = (x, y) => [id('h', x, y), id('h', x, y + 1), id('v', x, y), id('v', x + 1, y)], P = [cell(0, 0), cell(1, 0), cell(0, 1), cell(1, 1)], b = 0.7, w = Math.tanh(b), sum = (C) => { const L = E.map((_, i) => C.filter((c) => c.includes(i)).length % 2); let z = 0, m = 0; for (let n = 0; n < 4096; n++) { const u = (i) => ((n >> i) & 1 ? -1 : 1), g = Math.exp(b * P.reduce((s, p) => s + p.reduce((r, i) => r * u(i), 1), 0)); z += g; m += g * L.reduce((r, on, i) => (on ? r * u(i) : r), 1); } return m / z; }; near(sum([P[0]]), w); near(sum([P[0], P[1], P[2]]), w ** 3); near(sum(P), w ** 4); }
  assert.equal(cellEdge(['1,1', '2,1', '1,2', '2,2']), 8); assert.equal(cellEdge(['1,1', '2,1', '1,2']), 8); assert.equal(cellEdge(['0,1', '1,1', '2,1', '3,1']), 10); assert.equal(gaugeForm.minus([1, 2]), -3);
});

test('string theory: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The guiding curves have the speed 1 and the length 2. The spin, added up over the string, is the area inside compared with a circle.
  for (const k of ['round', 'twice', 'square', 'line']) { const h = 1e-5; for (const u of [0.13, 0.77, 1.31, 1.9]) { const a = stringGuide(k, u - h), b = stringGuide(k, u + h); near(Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * h), 1, 1e-6); stringGuide(k, u).forEach((x, i) => near(x, stringGuide(k, u + 2)[i])); } let J = 0; for (let i = 0; i < 400; i++) for (const t of [0.05, 0.31, 0.62, 0.87]) { const s = (i + 0.5) / 400, x = stringPoint(k, t, s), a = stringPoint(k, t - h, s), b = stringPoint(k, t + h, s); J += (x[0] * (b[1] - a[1]) - x[1] * (b[0] - a[0])) / (2 * h) / 1600; } near(J * 2 * Math.PI, stringSpin[k], 5e-3); }
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => stringSums(n).length), [1, 1, 2, 3, 5]);
  // Ten dimensions: 8, 128 and 1152 on both sides, and in no other dimension the lowest numbers agree.
  { const { B, F } = stringCounts(10); assert.deepEqual([B[1], B[3], B[5], B[7]], F.slice(0, 4)); assert.deepEqual(F.slice(0, 3), [8, 128, 1152]); assert.deepEqual([B[0], B[2]], [1, 36]); for (const D of [4, 6, 8, 12]) { const c = stringCounts(D); assert.equal(c.B[1], D - 2); assert.equal(c.F[0], 2 ** (D / 2 - 2)); assert.notEqual(c.B[1], c.F[0]); } }
  for (const R of [0.25, 0.5, 1, 2, 4]) { for (let n = 0; n < 4; n++) for (let w = 0; w < 4; w++) near(windingEnergy(n, w, R), windingEnergy(w, n, 1 / R)); assert.ok(Math.min(windingEnergy(1, 0, R), windingEnergy(0, 1, R)) <= 1); }
  { const seen = new Set(); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) seen.add(freeStrings([a, b, c])); assert.deepEqual([...seen].sort((a, b) => a - b), [3, 5, 9]); }
  { const e = 1e-2; let s = 0; for (let n = 1; n < 5000; n++) s += n * Math.exp(-e * n); near(s - 1 / e ** 2, -1 / 12, 1e-5); near(s, 1 / (4 * Math.sinh(e / 2) ** 2), 1e-6); }
});

test('quantum information: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), R = Math.PI / 180;
  // The gates as matrices on (alpha, beta) turn the sphere as the figure does.
  { const r = Math.SQRT1_2, M = { X: [[0, 0], [1, 0], [1, 0], [0, 0]], Z: [[1, 0], [0, 0], [0, 0], [-1, 0]], H: [[r, 0], [r, 0], [r, 0], [-r, 0]], T: [[1, 0], [0, 0], [0, 0], [r, r]] }, mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
    for (const [g, m] of Object.entries(M)) for (const [a, p] of [[0, 0], [35, 10], [90, 200], [140, 77], [180, 0]]) { const x = [Math.cos((a * R) / 2), 0], y = [Math.sin((a * R) / 2) * Math.cos(p * R), Math.sin((a * R) / 2) * Math.sin(p * R)], u = add(mul(m[0], x), mul(m[1], y)), w = add(mul(m[2], x), mul(m[3], y)), v = blochGate(g, blochPoint(a, p)); near(v[0], 2 * (u[0] * w[0] + u[1] * w[1])); near(v[1], 2 * (u[0] * w[1] - u[1] * w[0])); near(v[2], u[0] ** 2 + u[1] ** 2 - w[0] ** 2 - w[1] ** 2); } }
  { const all = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) for (const d of [-1, 0, 1]) if (a || b || c || d) all.push([a, b, c, d]); assert.ok(all.every((m) => qubitTangle(m) <= 1 + 1e-12)); assert.ok(all.filter((m) => m.filter((x) => x).length === 3).every((m) => Math.abs(qubitTangle(m) - 2 / 3) < 1e-12)); }
  { let best = 0; for (let a = 0; a < 360; a += 15) for (let b = 0; b < 360; b += 15) for (let c = 0; c < 360; c += 15) best = Math.max(best, Math.abs(chshValue([0, a, b, c]))); near(best, 2 * Math.SQRT2); near(chshValue([0, 90, 225, 135]), 2 * Math.SQRT2); }
  for (const n of [4, 8, 16]) for (let k = 0; k <= 8; k++) { const a = groverSearch(n, 2 * k); near(a[1] ** 2, Math.sin((2 * k + 1) * Math.asin(1 / Math.sqrt(n))) ** 2); near(a.reduce((s, x) => s + x * x, 0), 1); }
  for (let i = 0; i < 8; i++) { const f = [i & 1, (i >> 1) & 1, i >> 2], b = codeBlame(f), g = f.map((x, j) => (j === b ? 1 - x : x)), n = f[0] + f[1] + f[2]; assert.deepEqual(g, n < 2 ? [0, 0, 0] : [1, 1, 1]); }
});

test('integrable systems: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), diff = (f, x, h) => (f(x - 2 * h) - 8 * f(x - h) + 8 * f(x + h) - f(x + 2 * h)) / (12 * h);
  // Two solitons solve the equation, and far away each has its height and is moved as the page says.
  for (const [x, t] of [[0.3, 0], [-1, 0.1], [2.2, 0.31], [-3, -0.4]]) { const u = (y, s) => twoWaves(y, s, 1, 1.5), h = 0.02, ux = diff((y) => u(y, t), x, 1e-3), u3 = (u(x - 3 * h, t) - 8 * u(x - 2 * h, t) + 13 * u(x - h, t) - 13 * u(x + h, t) + 8 * u(x + 2 * h, t) - u(x + 3 * h, t)) / (8 * h ** 3); near(diff((s) => u(x, s), t, 1e-4) + 6 * u(x, t) * ux + u3, 0, 2e-2); }
  { const b = 1.75, d = 0.5 * Math.log((b + 1) / (b - 1)), t = -3; near(twoWaves(4 * t + d, t, 1, b), 2, 1e-6); near(twoWaves(4 * b * b * t - d / b, t, 1, b), 2 * b * b, 1e-6); near(twoWaves(0, 0, 1, b), 2 * (b * b - 1)); }
  for (const t of [0, 0.5, 1.7, 3]) { const m = laxFlow(t, 0), h = 1e-5, p = laxFlow(t + h, 0), q = laxFlow(t - h, 0); near(topEigenvalue(m), 1); near((p[0] - q[0]) / (2 * h), 2 * m[1] ** 2, 1e-6); near((p[1] - q[1]) / (2 * h), m[1] * (m[2] - m[0]), 1e-6); near(laxFlow(t, 1e-4)[0], m[0], 1e-3); }
  assert.deepEqual([2, 6, 12].map((V) => boundStates(V)), [[1], [2, 1], [3, 2, 1]]); for (const V of [2, 6, 12]) near(sentBack(V, 0.3), 0); assert.ok(sentBack(4, 0.3) > 0.01);
  for (const v of [[1, 0, -1], [2, 1, -1], [2, -1, 0], [-2, 0, 1]]) { const e = todaRun(v, 14).at(-1)[2], s = [...v].sort((a, b) => a - b); e.forEach((x, i) => near(x, s[i], 0.03)); }
  for (const k of ['one', 'two', 'pair', 'breather']) for (const [x, t] of [[0.4, 0.7], [-1.3, 2], [2, -1.1]]) { const f = (y, s) => 2 * Math.PI * pendulumChain(k, y, s), h = 1e-3; near((f(x, t + h) - 2 * f(x, t) + f(x, t - h) - f(x + h, t) + 2 * f(x, t) - f(x - h, t)) / h ** 2 + Math.sin(f(x, t)), 0, 1e-4); }
  assert.deepEqual(['one', 'two', 'pair', 'breather'].map((k) => chainTurns(k, 1.3)), [1, 2, 0, 0]);
});

test('mathematical finance: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The formula against the mean of the payment under the fair chances, and the number of shares against the slope.
  for (const [S, v, T] of [[100, 0.2, 1], [80, 0.35, 0.5], [130, 0.1, 2]]) { let m = 0; const n = 4000; for (let i = 0; i < n; i++) { const z = -8 + (16 * (i + 0.5)) / n; m += (Math.max(S * Math.exp((-v * v * T) / 2 + v * Math.sqrt(T) * z) - 100, 0) * Math.exp((-z * z) / 2) * 16) / n / Math.sqrt(2 * Math.PI); } near(callPrice(S, 100, v, T)[0], m, 1e-3); near(callPrice(S, 100, v, T)[1], (callPrice(S + 0.1, 100, v, T)[0] - callPrice(S - 0.1, 100, v, T)[0]) / 0.2, 1e-3); }
  near(normalChance(1.96), 0.9750021, 1e-6); near(normalChance(-1.96), 0.0249979, 1e-6);
  for (const m of [-0.2, 0, 0.2]) { const x = callCopies(256, m); assert.ok(Math.max(...x.map(Math.abs)) < 2); near(x.reduce((a, b) => a + b, 0) / 40, 0, 0.2); }
  { let best = 0; for (let i = 0; i < 64; i++) best = Math.max(best, stopPlan(Array.from({ length: 6 }, (_, j) => ((i >> j) & 1) === 1))[0]); near(best, 1.392); near(stopPlan(new Array(6).fill(false))[0], 0.864); }
  { const x = financePath('rough'), y = financePath('smooth'); near(pathSteps(x, 1024)[1], 1, 0.05); assert.ok(pathSteps(y, 1024)[1] < 0.02); for (const n of [16, 64, 256, 1024]) assert.ok(pathSteps(x, n)[0] >= pathSteps(x, n / 4)[0]); }
  for (const s of [0.05, 0.1, 0.15]) { assert.ok(impliedVolatility(60, s) > impliedVolatility(100, s) && impliedVolatility(150, s) > impliedVolatility(100, s)); } near(impliedVolatility(130, 0), 0.2, 1e-6);
});

test('Kalman filtering: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  for (const [q, r] of [[1, 4], [2, 4], [1, 0.8], [3, 1]]) { const [P, K] = steadyFilter(q, r); let p = 8; for (let i = 0; i < 200; i++) p = filterStep(p, q, r); near(p, P); near(walkError(K, q, r), P); for (const k of [K - 0.05, K + 0.05]) assert.ok(walkError(k, q, r) > P); }
  { const g = estimateDice(7); let x = 0, z = 0, s = 0; const n = 200000; for (let i = 0; i < n; i++) { x += g(); z += 0.6 * (x + 2 * g() - z); s += (z - x) ** 2; } near(s / n, walkError(0.6, 1, 4), 0.03); }
  // The look back is the best fit to all measurements: solve the normal equations for the places and speeds directly.
  { const y = [0.6, 1.4, 1.7, 3.2, 3.6, 5.4, 5.7, 7.3, 7.8], q = 0.1, n = y.length, N = 2 * n, A = Array.from({ length: N }, () => new Array(N + 1).fill(0)), add = (c, w, b) => { for (const [i, a] of c) { for (const [j, d] of c) A[i][j] += w * a * d; A[i][N] += w * a * b; } };
    add([[0, 1]], 1 / 100, 0); add([[1, 1]], 1 / 4, 0); y.forEach((v, i) => add([[2 * i, 1]], 1, v)); const D = q * q * (1 / 3 - 1 / 4), I = [q / D, -q / 2 / D, q / 3 / D];
    for (let t = 0; t + 1 < n; t++) { const u = [[2 * t, -1], [2 * t + 1, -1], [2 * t + 2, 1]], v = [[2 * t + 1, -1], [2 * t + 3, 1]], put = (c, d, w) => { for (const [i, a] of c) for (const [j, b] of d) A[i][j] += w * a * b; }; put(u, u, I[0]); put(u, v, I[1]); put(v, u, I[1]); put(v, v, I[2]); }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k <= N; k++) A[j][k] -= f * A[i][k]; }
    const [f, b] = trackShip(y, q, 1); b.forEach((v, i) => near(v, A[2 * i][N] / A[2 * i][2 * i], 1e-6)); near(f[n - 1], b[n - 1]); }
  { let c = [1, 0, 1]; for (let i = 0; i < 8; i++) { c = lookAt(moveOn(c), 1, 0.25); assert.ok(c[0] >= 1); } c = lookAt([4, 2, 3], 0, 1); near(c[0] + c[2], 3); }
});

test('reinforcement learning: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  { const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length; assert.ok(mean(machineWins(0.1)) > 0.65); assert.ok(mean(machineWins(0).slice(400)) < 0.6); near(mean(machineWins(1)), 0.5, 0.01); }
  journeyMeans(1000).forEach((x, i) => near(x, (i + 1) / 6, 0.05)); assert.ok(journeyMeans(1).every((x) => x === undefined || x === 0 || x === 1));
  assert.deepEqual(rideValues(5), [[0.5, 0.5, 0.5, 0.5, 0.75], [0.5, 0.5, 0.75, 0.75, 0.75]]); assert.ok(rideValues(10)[0][2] === 0.5 && rideValues(11)[0][2] > 0.5);
  for (let i = 1; i <= 8; i++) { const [q, a] = cliffPath('q', i / 20), [s, b] = cliffPath('s', i / 20); assert.equal(q.length, 8); assert.equal(s.length, 10); assert.ok(b > a); }
  for (let c = 0; c < 1; c += 0.05) assert.ok(growFactor(0.5, c) < 1); assert.ok(growFactor(1, 0.9) > 1); near(growFactor(1, 0.5), 1);
});

test('POMDPs: the numbers behind each figure', () => {
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), grid = Array.from({ length: 101 }, (_, i) => i / 100);
  for (const p of [0.2, 0.5, 0.7]) { const [x, y, z] = blindSteps(p); near(x, 1 + p * y + (1 - p) * x); near(y, 1 + (1 - p) * x); near(z, 1 + p * z); }
  assert.deepEqual(countingSteps(2), [2, 1, 3]);
  near(tigerBelief(1, 0.85), 0.85); { let b = 0.5; for (let i = 0; i < 3; i++) b = (0.85 * b) / (0.85 * b + 0.15 * (1 - b)); near(tigerBelief(3, 0.85), b); }
  // The walk of the lead, step by step.
  for (const k of [1, 2, 3, 4]) { let d = new Map([[0, 1]]), right = 0, mean = 0; for (let t = 1; t < 400; t++) { const n = new Map(); for (const [x, w] of d) for (const [y, q] of [[x + 1, 0.85], [x - 1, 0.15]]) { if (Math.abs(y) === k) { mean += t * w * q; if (y > 0) right += w * q; } else n.set(y, (n.get(y) ?? 0) + w * q); } d = n; } const [P, n] = listenPatience(k); near(P, right); near(n, mean); near(listenGain(k, 2), 110 * P - 100 - 2 * n); }
  // Without throwing anything away the best values are the same.
  { let G = [[0, 0]]; for (let t = 1; t <= 3; t++) { G = longerPlans(G, 1); for (const b of grid) near(topLine(G, b), topLine(exactLines(t), b)); } }
  { const E = endlessLines(), N = lineEnvelope(longerPlans(E, 0.95)); for (const b of grid) near(topLine(E, b), topLine(N, b), 0.01); for (let m = 3; m <= 13; m++) for (const b of grid) assert.ok(topLine(sampledLines(m), b) <= topLine(E, b) + 0.001); }
});

test('partial differential equations: 1 − erf, the spread of a warm interval, characteristic slopes', () => {
  assert.ok(Math.abs(erfc(1) - 0.15729920705) < 1e-10 && Math.abs(erfc(1.9999) - erfc(2.0001)) < 1e-5 && Math.abs(erfc(4) / 1.541725790e-8 - 1) < 1e-6);
  // Heat is conserved, and the solution satisfies u_t = u_xx.
  let sum = 0; for (let x = -30; x < 30; x += 0.01) sum += 0.01 * boxHeat(x, 2, -1, 1);
  assert.ok(Math.abs(sum - 2) < 1e-6);
  const h = 1e-3, u = (x, t) => boxHeat(x, t, -1, 1);
  for (const x of [0, 0.7, 2.5]) assert.ok(Math.abs((u(x, 1 + h) - u(x, 1 - h)) / (2 * h) - (u(x + h, 1) - 2 * u(x, 1) + u(x - h, 1)) / h ** 2) < 1e-4);
  assert.deepEqual(slopes(1, 1), [1]); assert.deepEqual(slopes(0, 1), []); assert.deepEqual(slopes(0, -1), [1, -1]);
});

test('smooth manifolds: the transition map, the polar components, flows, the walk of four legs', () => {
  const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  // A line from N through the point meets the axis in u, one from S in 1/u.
  for (const u of [-2, 0.5, 3]) { const [x, y] = onCircle(u); near(x * x + y * y, 1); near(x / (1 - y), u); near(x / (1 + y), 1 / u); }
  // The components in polar coordinates are the velocities of r and θ along a curve with the velocity v.
  const h = 1e-6, p = [1, 2], v = [-1, 0.5], at = (s) => [p[0] + s * v[0], p[1] + s * v[1]], [dr, da] = polar(p, v);
  near((Math.hypot(...at(h)) - Math.hypot(...at(-h))) / (2 * h), dr); near((Math.atan2(...at(h).reverse()) - Math.atan2(...at(-h).reverse())) / (2 * h), da);
  for (const [field, X] of [['x', (x) => x], ['x2', (x) => x * x]]) near((flow(field, 0.5, 1 + h) - flow(field, 0.5, 1 - h)) / (2 * h), X(flow(field, 0.5, 1)));
  assert.ok(Number.isNaN(flow('x2', 0.5, 2)) && Number.isNaN(flow('x2', -1, -1)));
  const gap = (Y, q, t) => { const l = legs(Y, q, t); return [l[4][0] - q[0], l[4][1] - q[1]]; };
  assert.deepEqual(gap('xdy', [1, -1], 0.5), [0, 0.25]); assert.deepEqual(gap('dy', [1, -1], 1), [0, 0]); near(gap('sq', [-1, 0], 0.01)[1] / 1e-4, -1, 0.01);
});

test('smooth manifolds: differentials of the maps, a field round the circle, bumps, the figure eight', () => {
  const h = 1e-6, p = [0.5, -1];
  for (const { f, d } of Object.values(MAPS)) d(p).forEach((col, j) => { const q = p.map((c, k) => c + (k === j ? h : 0)); f(q).forEach((c, k) => assert.ok(Math.abs((c - f(p)[k]) / h - col[k]) < 1e-5)); });
  assert.equal(rank(MAPS.fold.d([1, 0])), 1); assert.equal(rank(MAPS.pinch.d([0, 1])), 1); assert.equal(rank(MAPS.pinch.d([-1, 0])), 2);
  assert.equal(turns([1, 1, 0, -1, -1, 1]), 2); assert.equal(turns([1, 0, 1, 1, 1, 1]), 0); assert.equal(around([2, -1], 0), 2); assert.equal(around([2, -1], 1), -1); assert.equal(around([2, -1], 2), 2);
  assert.deepEqual(bumps(2, 1), [0, 0, 0]); assert.equal(bumps(3, 1.5)[1], 1);
  assert.ok(Math.hypot(...eight(3.1)) < 0.1 && Math.hypot(...eight(1.5)) > 0.9);
});

test('real analysis: δ for 1/x, upper and lower sums, partial sums, the swing of a family, averages', () => {
  const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  // keeps() against the definition, on a fine grid of x.
  for (const [a, d] of [[1, 0.3], [1, 0.35], [0.5, 0.1], [0.5, 0.15], [0.2, 0.05]]) assert.equal(keeps(a, d, 0.5), Array.from({ length: 1999 }, (_, i) => a - d + (d * (i + 1)) / 1000).every((x) => x > 0 && Math.abs(1 / x - 1 / a) < 0.5));
  for (const n of [1, 7, 8]) { let U = 0; for (let i = 1; i <= n; i++) U += (i / n) ** 2 / n; near(sums(n).U, U); near(sums(n).U - sums(n).L, 1 / n); }
  assert.ok(sums(7).U >= 0.4 && sums(8).U < 0.4);
  for (const [x, N] of [[0.5, 4], [1.2, 3]]) near(Math.abs(partial(x, N) - 1 / (1 + x * x)), x ** (2 * N + 2) / (1 + x * x));
  for (const f of ['harmonic', 'geometric']) { let s = 0; for (let k = 0; k < 4000; k++) s += TERMS[f][0](k) + TERMS[f][1](k); near(s, f === 'harmonic' ? Math.LN2 : 2 / 3, 1e-3); }
  assert.ok(SWING.powers(20, 0.03) < 0.5 && SWING.powers(20, 0.04) > 0.5 && [1, 2, 3, 9].every((n) => SWING.waves(n, 0.4) <= 0.4 + 1e-9));
  near(smooth(ROUGH.jump, 0, 0.3), 0.5, 1e-3); near(smooth(ROUGH.jump, 0.5, 0.5), 1); near(smooth(ROUGH.corner, 0, 0.4), 2 * smooth(ROUGH.corner, 0, 0.2));
  assert.deepEqual([mean(0, 1), mean(0.5, 0.5), mean(-0.5, 1), mean(-1, 0.5)], [0.5, 1, 0.25, 0]);
  for (const x of [0, 1, 2.3]) near((total(x + 1e-5) - total(x - 1e-5)) / 2e-5, rate(x));
});

test('real analysis: points on the two curves, the zigzag, the Cantor set, the covering', () => {
  for (const [x, y] of CURVES.circle.spots) assert.ok(Math.abs(x * x + y * y - 1) < 1e-9);
  for (const [x, y] of CURVES.leaf.spots) assert.ok(Math.abs(x ** 3 + y ** 3 - 3 * x * y) < 1e-9 && Math.abs(x) < 2.4 && Math.abs(y) < 2.4);
  // No partition of the zigzag beats its turns, and none is below the difference of the ends.
  const P = [0.5, 1, 1.5, 2, 2.5, 3, 3.5], all = P.flatMap((a) => P.flatMap((b) => P.map((c) => [a, b, c]))).filter(([a, b, c]) => a <= b && b <= c).map(variation);
  assert.equal(Math.max(...all), 5); assert.equal(Math.min(...all), 1); assert.equal(variation([1, 2, 3]), 5);
  assert.ok(Math.abs(stage(5).reduce((s, [a, b]) => s + b - a, 0) - (2 / 3) ** 5) < 1e-9);
  assert.equal(new Set(LISTED.map(([p, q]) => p / q)).size, LISTED.length);
  assert.ok(covers(greedy()) && !covers(['B', 'D', 'E']) && COVER.length === 6);
});

test('two humps of a wave: no spike where two halves meet, and the far one reaches 0 from t = 3 until t = 4', () => {
  for (const t of [0.5, 1]) for (let x = -5; x <= 5; x += 0.25) {
    const beside = Math.max(twoHumps(x - 0.01, t, true), twoHumps(x + 0.01, t, true));
    assert.ok(twoHumps(x, t, true) <= beside, `a spike at x = ${x}, t = ${t}`);
  }
  assert.equal(twoHumps(0, 1, true), 0.5);
  for (const [t, effect] of [[2.75, 0], [3, 0.5], [3.75, 0.5], [4, 0]]) assert.equal(twoHumps(0, t, true) - twoHumps(0, t, false), effect);
});

test('L-functions: factors, point counts against forms, the functional equation, zeta, class numbers', () => {
  const on = [true, false, true, false, true]; for (let m = 1; m <= 12; m++) for (let n = 1; n <= 12; n++) assert.equal(kept(m * n, on), kept(m, on) && kept(n, on));
  assert.ok(Math.abs(zeta(2) - Math.PI ** 2 / 6) < 1e-9); assert.ok(Math.abs(zeta(0) + 0.5) < 1e-9); assert.ok(Math.abs(zeta(-1) + 1 / 12) < 1e-9); assert.ok(Math.abs(zeta(0.5) + 1.4603545088) < 1e-8);
  assert.ok(zeta(2) - eulerProduct(2, 4) < 0.05 && zeta(2) - eulerProduct(2, 3) > 0.05); assert.ok(eulerProduct(1, 5) < 5 && eulerProduct(1, 6) > 5); assert.ok(Math.abs(corrected(0.5, 30) - zeta(0.5)) < 0.001);
  // The product formulas of the forms of levels 11 and 32 against counted points, and Hasse's bound.
  assert.deepEqual(curveCoefficients(0, 60), EIGENFORMS.f11.a); assert.deepEqual(curveCoefficients(3, 60), EIGENFORMS.f11.a); assert.deepEqual(curveCoefficients(1, 60), etaProduct([[4, 2], [8, 2]], 60).map((x) => x + 0));
  assert.deepEqual(curveCoefficients(2, 13), [0, 1, -2, -3, 2, -2, 6, -1, 0, 6, 4, -5, -6, -2]);
  for (let c = 0; c < 4; c++) for (const p of [2, 3, 5, 7, 11, 13]) { assert.ok(Math.abs(curveTrace(c, p)) <= 2 * Math.sqrt(p)); assert.ok(curvePoints(c, p).length + 1 < 2 * (p + 1)); if (CUBICS[c].N % p === 0) assert.ok(Math.abs(curveTrace(c, p)) <= 1); }
  assert.deepEqual(EIGENFORMS.delta.a.slice(0, 6), [0, 1, -24, 252, -1472, 4830]); assert.deepEqual(primePowers(-24, 2 ** 11, 2), [1, -24, -1472]);
  // The symmetry of each form, from its series on both sides of t = 1, and of Λ.
  for (const f of Object.values(EIGENFORMS)) {
    const series = (t) => f.a.reduce((x, c, n) => x + c * Math.exp((-2 * Math.PI * n * t) / Math.sqrt(f.N)), 0);
    for (const t of [0.7, 0.85]) assert.ok(Math.abs(series(t) - onAxis(f, t)) < 1e-6 * Math.max(1, Math.abs(series(t))), `${f.name} at ${t}`);
    for (let j = 0; j <= 4; j++) assert.ok(Math.abs(lambda(f, (f.k + j) / 2) - f.w * lambda(f, (f.k - j) / 2)) < 1e-9);
  }
  assert.deepEqual(FIELDS.map(classNumber), [1, 1, 1, 1, 1, 2, 1, 2, 3, 2, 1]);
  for (const d of FIELDS) { let x = 0; for (let n = 1; n <= 20000; n++) x += kronecker(d, n) / n; assert.ok(Math.abs(x - atOne(d)) < 0.002, `${d}`); }
});

test('Galois theory: permutations, automorphisms, fixed fields, derived series, classes, polygons', () => {
  const perms = (n) => (n ? perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]]), then = (p, q) => q.map((i) => p[i]), key = (p) => p.join();
  assert.equal(perms(4).filter((p) => keptRelations(p).every(Boolean)).length, 4); assert.equal(ROOTS4.length, 4);
  for (const n of [3, 4]) { const G = [0, 1].flatMap((f) => Array.from({ length: n }, (_, k) => auto(n, k, !!f))), S = new Set(G.map(key)); assert.equal(S.size, 2 * n); for (const p of G) for (const q of G) assert.ok(S.has(key(then(p, q)))); }
  assert.ok([0, 1, 2, 3].every((k) => [true, false].every((f) => auto(4, k, f).filter((x, i) => x === i).length !== 1))); assert.equal(orderOf(auto(3, 1, false)), 3);
  for (const c of [ADJOINED.cos]) for (const [x] of c.roots) assert.ok(Math.abs(x ** 3 - 3 * x + 1) < 1e-9 && c.roots.some(([y]) => Math.abs(x * x - 2 - y) < 1e-9));
  for (let c = -9; c <= 9; c++) assert.equal(conjugates(c).length, Math.abs(c) === 1 ? 2 : 4);
  for (let k = 0; k < 8; k++) { const H = generated(['s', 't', 'st'].filter((_, i) => k & (1 << i))); assert.equal(H.length * fixed(H).length, 4); for (const a of H) for (const b of H) assert.ok(H.some((h) => SIGNS[h].every((x, i) => x === SIGNS[a][i] * SIGNS[b][i]))); }
  // Derived series and conjugacy classes, from the permutations themselves.
  const even = (p) => p.reduce((s, x, i) => s + p.slice(i).filter((y) => y < x).length, 0) % 2 === 0, inverse = (p) => p.map((_, i) => p.indexOf(i));
  const closure = (gens, n) => { const S = new Map([[key(perms(n).find((p) => p.every((x, i) => x === i))), Array.from({ length: n }, (_, i) => i)]]); for (const p of S.values()) for (const g of gens) { const q = then(p, g); if (!S.has(key(q))) S.set(key(q), q); } return [...S.values()]; };
  const GROUPS = { S3: perms(3), A4: perms(4).filter(even), S4: perms(4), A5: perms(5).filter(even), S5: perms(5), D4: [0, 1].flatMap((f) => [0, 1, 2, 3].map((k) => auto(4, k, !!f))) };
  for (const [name, orders] of Object.entries(SERIES)) { let G = GROUPS[name]; for (const o of orders) { assert.equal(G.length, o, name); const C = new Map(); for (const a of G) for (const b of G) { const c = then(then(a, b), then(inverse(a), inverse(b))); C.set(key(c), c); } G = closure([...C.values()], G[0].length); } assert.equal(G.length, orders.at(-1)); }
  for (const [name, sizes] of Object.entries(CLASSES)) { const G = GROUPS[name], seen = new Set(), out = []; for (const a of G) { if (seen.has(key(a))) continue; const c = new Set(G.map((g) => key(then(then(g, a), inverse(g))))); c.forEach((x) => seen.add(x)); out.push(c.size); } assert.deepEqual(out.sort((a, b) => a - b), sizes); }
  assert.deepEqual([0, 2, 4, 6, 8, 10].map((a) => realRoots(a).length), [1, 1, 3, 3, 3, 3]);
  assert.deepEqual(Array.from({ length: 58 }, (_, i) => i + 3).filter((n) => powerOfTwo(phi(n))), [3, 4, 5, 6, 8, 10, 12, 15, 16, 17, 20, 24, 30, 32, 34, 40, 48, 51, 60]); assert.equal(factored(60), '2^2 · 3 · 5');
});

test('algebraic de Rham cohomology: differentials at a point, primitives, the part of type (1, 0), Hodge numbers, reduction by exact forms', () => {
  // Every point lies on its curve, and only the double point and the cusp have two independent differentials.
  const value = /** @type {Record<string, (x: number, y: number) => number>} */ ({ circle: (x, y) => x * x + y * y - 1, node: (x, y) => y * y - x ** 3 - x * x, cusp: (x, y) => y * y - x ** 3 });
  for (const [k, { points: all, df }] of Object.entries(PLANE)) for (const z of all) { assert.ok(Math.abs(value[k](...z)) < 1e-9); assert.equal(differentials(df(z)), k !== 'circle' && Math.hypot(...z) < 1e-9 ? 2 : 1); }
  assert.deepEqual([-2, -1, 0, 2].map((n) => hasPrimitive(n, 0)), [true, false, true, true]); assert.deepEqual([-1, 1, 2, 5].map((n) => hasPrimitive(n, 3)), [false, true, false, false]);
  // The integrals of c·dz + its conjugate over the paths to 1 and τ are m and n again.
  for (const t of [[0, 1], [0.5, 2], [-1.5, 0.5]]) for (const [m, n] of [[1, 1], [0, 2], [-3, 1]]) { const [a, b] = part([t[0], t[1]], [m, n]); assert.ok(Math.abs(2 * a - m) < 1e-9 && Math.abs(2 * (a * t[0] - b * t[1]) - n) < 1e-9); }
  assert.deepEqual(hodge([[1, 2, 1], [2, 4, 2], [1, 2, 1]]), { b: [1, 4, 6, 4, 1], mirror: true, serre: true }); assert.equal(hodge([[1, 1, 0], [0, 0, 0], [0, 0, 1]]).mirror, false);
  // d(xⁿy) = (n·xⁿ⁻¹(x³ − x) + xⁿ(3x² − 1)/2)·dx/y at a value of x.
  for (const n of [0, 1, 2]) { const x = 1.7, sum = exact(n).reduce((s, c, k) => s + c * x ** k, 0); assert.ok(Math.abs(sum - (n * x ** (n - 1) * (x ** 3 - x) + (x ** n * (3 * x * x - 1)) / 2)) < 1e-9); }
  assert.deepEqual(reduce([0, 0, 0, 1, 0], 1).map(fraction), ['0', '3/5', '0', '0', '0']); assert.deepEqual(reduce(reduce([0, 0, 0, 0, 1], 2), 0).map(fraction), ['5/21', '0', '0', '0', '0']);
});

test('first-order logic: quantifiers, modus ponens, the model of terms, sizes, dense orders', () => {
  // The two orders of the quantifiers, on all 512 relations, against the definition.
  const three = [0, 1, 2]; for (let m = 0; m < 512; m++) { const R = three.map((x) => three.map((y) => !!(m & (1 << (3 * x + y))))), q = quantifiers(R); assert.equal(q.each, three.every((x) => three.some((y) => R[x][y]))); assert.equal(q.one, three.some((y) => three.every((x) => R[x][y]))); assert.ok(!q.one || q.each); }
  assert.deepEqual(binders(['x', 'x', 'x', 'y', 'x'], false), [1, null, null]); assert.deepEqual(binders(['x', 'y', 'x', 'y', 'x'], true), [0, 1, 0]);
  // Whatever modus ponens gives is true if the premises are.
  const close = (F) => { const all = [...F]; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const f = ponens(all[i], all[j]); if (f && !all.some((g) => show(g) === show(f))) all.push(f); } return all; };
  assert.deepEqual(close(PREMISES.chain).slice(3).map((f) => show(f)).sort(), ['q', 'q → r', 'r']); assert.equal(close(PREMISES.back).length, 2);
  for (const F of Object.values(PREMISES)) for (let m = 0; m < 8; m++) { const v = { p: !!(m & 1), q: !!(m & 2), r: !!(m & 4) }; if (F.every((f) => truth(f, v))) assert.ok(close(F).every((f) => truth(f, v))); }
  // The terms modulo an equation, by following f from the first term.
  for (const w of [false, true]) for (let i = 0; i < 7; i++) for (let j = i + 1; j < 8; j++) { const n = j + +w, f = Array.from({ length: n }, (_, k) => (k + 1 < n ? k + 1 : i + +w)), T = termModel([j, i], w); assert.deepEqual([T.size, T.injective, T.onto], [n, new Set(f).size === n, new Set(f).size === n]); }
  assert.deepEqual([1, 2, 3, 4, 5, 6, Infinity].filter((n) => SIZES.slice(0, 3).every((s) => s.ok(n))), [4]);
  // The rule for ∃y against a search, on the integers and on quarter steps.
  const X = [-1, 0, 1, 2]; for (const x of X.flatMap((a) => X.flatMap((b) => X.map((c) => [a, b, c])))) for (const b of [[-1, 1, 1], [-1, -1, 1], [1, -1, 0], [-1, -1, -1], [0, 0, 1]]) for (const dense of [true, false]) { const y = Array.from({ length: 81 }, (_, k) => (k - 40) / (dense ? 4 : 1)).some((v) => x.every((q, i) => !b[i] || (b[i] < 0 ? q < v : v < q))); assert.equal(between(x, b, dense).some, y); if (dense) assert.equal(y, eliminated(b).every(([i, j]) => x[i] < x[j])); }
});

test('spectral graph theory: eigenvalues, cuts, walks, groups', () => {
  const { fiedler, CUBIC, TRIPLE, WALKS, apart, applied, best, embedding, energy, groups, pace, ratio, steady, walk } = SPECTRAL, { complete, cycle, degrees, eigen, laplacian, pieces, sides } = GRAPHS;
  const near = (a, b, e = 1e-8) => assert.ok(Math.abs(a - b) < e, a + ' ' + b);
  // Known spectra, and eigenvectors that are orthonormal.
  for (const n of [3, 5, 6, 8]) { eigen(laplacian(n, cycle([...Array(n).keys()]))).values.forEach((v, i) => near(v, Array.from({ length: n }, (_, k) => 2 - 2 * Math.cos((2 * Math.PI * k) / n)).sort((a, b) => a - b)[i])); eigen(laplacian(n, complete([...Array(n).keys()]))).values.forEach((v, i) => near(v, i ? n : 0)); }
  const graphs = Array.from({ length: 80 }, (_, s) => complete([0, 1, 2, 3, 4, 5]).filter((__, i) => ((s * 7919 + 13) * (i + 3) * 31) % 97 < 40 + (s % 30)));
  for (const E of graphs) {
    const M = laplacian(6, E), { values, vectors } = eigen(M), f = [1, 3, 0, 2, 2, 1];
    vectors.forEach((u, i) => { M.forEach((r, k) => near(r.reduce((s, x, j) => s + x * u[j], 0), values[i] * u[k], 1e-6)); vectors.forEach((w, j) => near(u.reduce((s, x, k) => s + x * w[k], 0), +(i === j), 1e-6)); });
    // Zeros count components; Lf and the energy; the largest eigenvalue 2 needs two sides.
    assert.equal(values.filter((v) => v < 1e-7).length, pieces(6, E)); near(applied(f, E).reduce((s, x, i) => s + x * f[i], 0), energy(f, E)); assert.equal(applied(f, E).reduce((s, x) => s + x, 0), 0);
    const nu = eigen(laplacian(6, E, true)).values; if (pieces(6, E) === 1) assert.equal(Math.abs(nu[5] - 2) < 1e-7, sides(6, E) !== null); assert.ok(nu[5] < 2 + 1e-9);
    if (pieces(6, E) === 1) assert.ok(values[1] / 2 <= best(6, E) + 1e-9);
  }
  // Cheeger's inequality on the two cubic graphs, and the lower bound 1 for the second one.
  for (const E of Object.values(CUBIC)) { const l = eigen(laplacian(8, E)).values[1], h = best(8, E); assert.ok(l / 2 <= h + 1e-9 && h <= Math.sqrt(6 * l)); assert.ok(degrees(8, E).every((x) => x === 3)); }
  near(best(8, CUBIC.neck), 0.5); near(best(8, CUBIC.cross), 1); near(ratio(8, CUBIC.neck, (i) => i < 4), 0.5);
  // Walks: the steady distribution stays, the bound of the theorem holds, and the cycle of six never gets below 1/2.
  for (const { n, E } of Object.values(WALKS)) for (const p of [false, true]) for (let t = 0; t <= 20; t++) { const pi = steady(n, E), d = apart(walk(n, E, t, p), pi); near(walk(n, E, t, p).reduce((s, x) => s + x, 0), 1); assert.ok(d <= pace(n, E, p) ** t / (2 * Math.sqrt(pi[0])) + 1e-9); if (n === 6 && E.length === 6 && !p) assert.ok(d >= 0.5 - 1e-9); }
  // Two components: the Fiedler vector has the sum 0 and one sign on each of them.
  { const { values, vectors } = fiedler(6, [...complete([0, 1, 2]), ...complete([3, 4, 5])]); near(values[1], 0); near(vectors[1].reduce((t, x) => t + x, 0), 0); assert.ok(vectors[1][0] * vectors[1][5] < -1e-3); }
  // Three triangles are found, and without the edges between them each one is a point.
  const g = groups(embedding(9, TRIPLE).at); assert.deepEqual(g.map((x, i) => x === g[3 * Math.floor(i / 3)]), Array(9).fill(true)); assert.equal(new Set(g).size, 3);
  const z = embedding(9, TRIPLE.slice(0, 9)); assert.ok(z.values[2] < 1e-9 && z.values[3] > 1); for (const i of [1, 2, 4, 5, 7, 8]) near(Math.hypot(z.at[i][0] - z.at[3 * Math.floor(i / 3)][0], z.at[i][1] - z.at[3 * Math.floor(i / 3)][1]), 0, 1e-7);
});

test('complexity theory: growth, witnesses, clauses for gates, cliques, a game, the diagonal', () => {
  const { FORMULAS, GATES, NUMBERS, TIMES, bits, clauseGraph, flipped, game, holds, total } = COMPLEXITY, yes = (m, k) => !!((m >> k) & 1);
  for (let n = 10; n <= 60; n++) assert.ok(TIMES.power(n) > TIMES.cube(n)); assert.ok(TIMES.power(9) < TIMES.cube(9)); assert.ok(2 ** 29 <= 1e9 && 2 ** 30 > 1e9 && 2 ** 39 <= 1e12 && 2 ** 40 > 1e12);
  const sums = Array.from({ length: 64 }, (_, m) => total(NUMBERS.map((__, i) => yes(m, i)))); assert.equal(sums.filter((s) => s === 38).length, 2); assert.ok(!sums.includes(39)); assert.equal(NUMBERS.reduce((s, x) => s + bits(x), 0) + bits(38), 31); assert.equal(bits(39), bits(38));
  // The clauses are true exactly for correct computations.
  for (let m = 0; m < 64; m++) { const v = Object.fromEntries([...'xyzgho'].map((s, i) => [s, yes(m, i)])); assert.equal(GATES.every((c) => holds(c, v)), v.g === (v.x && v.y) && v.h === !v.z && v.o === (v.g && v.h)); }
  // The largest clique is the largest number of clauses that are true together.
  for (const F of Object.values(FORMULAS)) {
    const { at, E } = clauseGraph(F), n = at.length; let clique = 0, most = 0;
    for (let m = 0; m < 2 ** n; m++) { const S = at.map((_, i) => i).filter((i) => yes(m, i)); if (S.every((i, k) => S.slice(k + 1).every((j) => E.some(([p, q]) => p === i && q === j)))) clique = Math.max(clique, S.length); }
    for (let m = 0; m < 8; m++) { const v = { a: yes(m, 0), b: yes(m, 1), c: yes(m, 2) }; most = Math.max(most, F.filter((c) => holds(c, v)).length); }
    assert.equal(clique, most);
  }
  assert.deepEqual(Object.values(FORMULAS).map((F) => F.length), [3, 4]);
  // The game: at least two ends for a win, at most four without one.
  let few = 8, many = 0; for (let m = 0; m < 256; m++) { const L = Array.from({ length: 8 }, (_, i) => yes(m, i)), k = L.filter(Boolean).length; assert.equal(game(L).top, [0, 1].some((a) => [0, 1].every((b) => [0, 1].some((c) => L[4 * a + 2 * b + c])))); if (game(L).top) few = Math.min(few, k); else many = Math.max(many, k); } assert.deepEqual([few, many], [2, 4]);
  for (let m = 0; m < 512; m++) { const T = [0, 1, 2].map((i) => [0, 1, 2].map((j) => yes(m, 3 * i + j))), D = flipped(T); assert.ok(T.every((r) => r.some((q, j) => q !== D[j]))); }
});

test('ZFC: finite sets, ordinals, sums, rules for counting and choosing, axioms below a height', () => {
  const { ALEPHS, FAMILIES, FIVE, RULES, STAGES, STEPS, axioms, elements, leaves, make, ordinal, rank, rule, sum, written } = ZFC, bit = (m, i) => !!((m >> i) & 1);
  assert.deepEqual(FIVE.map((s) => elements(s).length), [0, 1, 2, 3, 1]); assert.equal(STEPS.power(FIVE[1]), FIVE[2]); assert.equal(elements(STEPS.power(FIVE[2])).length, 4); assert.ok(elements(STEPS.power(FIVE[2])).includes(FIVE[4])); assert.equal(STEPS.union(FIVE[3]), FIVE[2]); assert.equal(STEPS.union(FIVE[0]), FIVE[0]); assert.equal(make([FIVE[1], FIVE[0], FIVE[1]]), FIVE[2]); assert.deepEqual([rank(FIVE[3]), leaves(FIVE[3])], [3, 4]);
  // Of the 32 sets only 0, 1, 2, 3 and 4 are ordinals, and none of them contains {1}.
  const good = Array.from({ length: 32 }, (_, m) => FIVE.map((__, i) => bit(m, i))).filter((on) => { const r = ordinal(on); return r.transitive && r.ordered; }); assert.deepEqual(good.map((on) => on.map(Number).join('')).sort(), ['00000', '10000', '11000', '11100', '11110']);
  const w = Infinity; assert.equal(written(sum([1, 2, w])), 'ω'); assert.equal(written(sum([w, 1, 2])), 'ω + 3'); assert.equal(written(sum([w, 1, w])), 'ω·2'); assert.equal(written(sum([0, 0, 0])), '0'); for (const a of [0, 1, 2, w]) for (const b of [0, 1, 2, w]) assert.notEqual(written(sum([a, b, 1])), 'ω');
  // The rules that are bijections, by the residues.
  const all = [1, 2, 3].flatMap((a) => [0, 1, 2].flatMap((b) => [1, 2, 3].flatMap((c) => [0, 1, 2].map((d) => [a, b, c, d])))); assert.deepEqual(all.filter((r) => rule(r).twice === undefined && rule(r).missed === undefined), [[2, 0, 2, 1], [2, 1, 2, 0]]);
  for (const r of all) if (rule(r).twice === undefined) assert.ok(r[0] === r[2] && r[0] > 1);
  const works = (f, q) => FAMILIES[f].filter((s) => RULES[q](s) !== null).length; assert.deepEqual(['natural', 'whole', 'real'].map((f) => ['least', 'near', 'middle'].map((q) => works(f, q))), [[3, 3, 0], [1, 3, 0], [0, 1, 2]]);
  assert.equal(ALEPHS.filter((a) => a.limit).length, 1); assert.deepEqual(STAGES.map((_, i) => Object.values(axioms(i)).filter((x) => !x).length), [4, 1, 3, 1, 0]);
});

test('probabilistic method: good orders, one-coloured sets, cuts, faults, a circle of sets, a growing graph, tails', () => {
  const { NET, PETERSEN, SETS, alike, below, coins, expected, lines, numbers, plain, tails, triangles, within } = CHANCE, bit = (m, i) => !!((m >> i) & 1), { components } = GRAPHS;
  const orders = Array.from({ length: 64 }, (_, m) => lines([0, 1, 2, 3, 4, 5].map((i) => bit(m, i))).length); assert.equal(orders.reduce((s, x) => s + x, 0) / 64, 3); assert.deepEqual([...new Set(orders)].sort(), [1, 3, 5]);
  assert.deepEqual([3, 4, 5, 6].map((k) => { let n = 3; while (alike(n + 1, k) < 1) n++; return n; }), [3, 6, 11, 17]); assert.equal(alike(5, 3), 2.5); assert.equal(alike(11, 5), 462 / 512);
  // The expected cut is the mean over all ways to place the free vertices, and one side never makes it smaller.
  const cuts = Array.from({ length: 64 }, (_, m) => expected([0, 1, 2, 3, 4, 5].map((i) => +bit(m, i)))); assert.equal(cuts.reduce((s, x) => s + x, 0) / 64, NET.length / 2); assert.equal(Math.max(...cuts), 6); assert.ok(cuts.includes(2));
  for (let q = 0; q < 729; q++) { const S = [0, 1, 2, 3, 4, 5].map((i) => [0, 1, null][Math.floor(q / 3 ** i) % 3]), E = expected(S); S.forEach((x, i) => { if (x === null) { const [a, b] = [0, 1].map((s) => expected(S.map((y, k) => (k === i ? s : y)))); assert.equal((a + b) / 2, E); } }); }
  assert.equal(PETERSEN.length, 15); let top = 0; for (let m = 0; m < 1024; m++) { const S = Array.from({ length: 10 }, (_, i) => i).filter((i) => bit(m, i)); top = Math.max(top, S.length - within(S).length); } assert.equal(top, 4);
  // A set of the circle shares points with two others; the least number of yellow points without a bad set is 2; A yellow and B blue never happens.
  assert.deepEqual(SETS.map((s) => SETS.filter((r) => r !== s && r.some((i) => s.includes(i))).length), [2, 2, 2, 2]); let few = 12, bad = 0; for (let m = 0; m < 4096; m++) { const c = Array.from({ length: 12 }, (_, i) => bit(m, i)), b = plain(c); if (b[0]) bad++; if (!b.some(Boolean)) few = Math.min(few, c.filter(Boolean).length); assert.ok(!(SETS[0].every((i) => c[i]) && SETS[1].every((i) => !c[i]))); } assert.equal(few, 2); assert.equal(bad / 4096, 1 / 16);
  // More edges for a larger p, and the goals can be met.
  for (const s of [1, 2, 3]) { const U = numbers(s); assert.equal(U.length, 190); let last = 0; for (let q = 0; q <= 30; q++) { const t = triangles(below(U, q / 100)).length; assert.ok(t >= last); last = t; } assert.equal(new Set(components(20, below(U, 0.3))).size, 1); } { const E = below(numbers(2), 0.09); assert.ok(E.length >= 15 && !triangles(E).length); }
  for (const n of [20, 50, 100]) { let all = 0; for (let k = 0; k <= n; k++) all += coins(n, k); assert.ok(Math.abs(all - 1) < 1e-9); for (let t = 1; t <= 20; t++) { const r = tails(n, t); assert.ok(r.exact <= r.chebyshev + 1e-12 && r.exact <= r.hoeffding); } } assert.ok(tails(100, 14).hoeffding < 0.05 && tails(100, 13).hoeffding > 0.05); assert.ok(tails(100, 7).chebyshev < tails(100, 7).hoeffding);
});

test('enumerative combinatorics: stars and bars, regions, inverse series, swaps, mirror images, triangulations and paths', () => {
  const { SERIES, TERMS, counted, cycles, descents, flip, heights, inversions, mirror, parts, product, toDiagonals, toPath, touch, triangles, turn, turns } = COUNTING, bits = (m, n) => Array.from({ length: n }, (_, i) => !!((m >> i) & 1));
  const rows = Array.from({ length: 64 }, (_, m) => parts(bits(m, 6))); assert.equal(new Set(rows.map(String)).size, 64); assert.equal(rows.filter((p) => p.length === 3).length, 15); assert.equal(rows.filter((p) => p.length === 4).length, 20); for (const p of rows) assert.equal(p.reduce((a, b) => a + b, 0) + p.length - 1, 6);
  // The only sums of terms that count each region once, or only the outer region of A.
  const pow = (n, k, f) => { for (let q = 0; q < k ** n; q++) f(Array.from({ length: n }, (_, i) => Math.floor(q / k ** i) % k)); }, once = [], outer = []; pow(7, 3, (t) => { const k = t.map((x) => x - 1), r = counted(k); if (r.every((x) => x === 1)) once.push(k); if (r.every((x, i) => x === (i ? 0 : 1))) outer.push(k); }); assert.deepEqual(once, [[1, 1, 1, -1, -1, -1, 1]]); assert.deepEqual(outer, [[1, 0, 0, -1, -1, 0, 1]]); assert.equal(TERMS.length, 7);
  const good = { one: [], fib: [], late: [] }; pow(4, 5, (t) => { const b = t.map((x) => x - 2); for (const a in good) if (product(SERIES[a], b).every((x, i) => x === (i ? 0 : 1))) good[a].push(b.join()); }); assert.deepEqual(good, { one: ['1,-1,0,0'], fib: ['1,-1,-1,0'], late: [] });
  // The product formulas for inversions and cycles, the Eulerian numbers, and what a swap changes.
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, k) => k !== i)).map((p) => [x, ...p]))), S4 = perms([1, 2, 3, 4]), tally = (f, n) => Array.from({ length: n }, (_, k) => S4.filter((p) => f(p) === k).length); assert.deepEqual(tally(inversions, 7), [1, 3, 5, 6, 5, 3, 1]); assert.deepEqual(tally((p) => cycles(p).length, 5), [0, 6, 11, 6, 1]); assert.deepEqual(tally(descents, 4), [1, 11, 11, 1]);
  for (const p of S4) for (let i = 0; i < 3; i++) { const q = p.map((x, k) => (k === i ? p[i + 1] : k === i + 1 ? p[i] : x)); assert.equal(Math.abs(inversions(q) - inversions(p)), 1); assert.equal(Math.abs(cycles(q).length - cycles(p).length), 1); }
  // Partitions in the box of 5 × 5: a tap keeps the shape, the mirror image twice leads back.
  const seen = new Set(['']), todo = [[]]; while (todo.length) { const l = todo.pop(); assert.deepEqual(mirror(mirror(l)), l); assert.ok(l.every((x, i) => !i || l[i - 1] >= x)); for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const m = touch(l, r, c); assert.equal((m[r] ?? 0) > c, !((l[r] ?? 0) > c)); if (!seen.has(m.join())) { seen.add(m.join()); todo.push(m); } } } assert.equal(seen.size, 252);
  // Both round trips, for all 14 triangulations and paths, and a change on either side stays inside.
  const words = Array.from({ length: 256 }, (_, m) => bits(m, 8).map((b) => (b ? 'U' : 'D')).join('')).filter((w) => heights(w).every((h) => h >= 0) && heights(w)[8] === 0); assert.equal(words.length, 14); const all = words.map((w) => toDiagonals(w)); assert.equal(new Set(all.map((D) => [...D].sort().join())).size, 14);
  words.forEach((w, i) => { const D = all[i], inner = new Set(D.join('')).size === 3, zeros = heights(w).slice(1, 8).filter((h) => !h).length; assert.equal(D.length, 3); assert.equal(toPath(D), w); assert.equal(triangles(D).length, 4); assert.ok(!(inner && zeros === 3)); assert.equal(D.filter((d) => d.includes('5')).length, zeros); if (zeros === 3) assert.ok(D.every((d) => d.includes('5'))); if (w.startsWith('UUUU')) assert.ok(D.every((d) => d.includes('0'))); for (const d of D) { const E = flip(D, d); assert.ok(words.includes(toPath(E))); assert.equal(toPath(flip(E, E.find((x) => !D.includes(x)))), w); } for (let k = 1; k < 8; k++) if (turns(w, k)) assert.ok(words.includes(turn(w, k))); });
  assert.equal(all.filter((D) => new Set(D.join('')).size === 3).length, 2);
});

test('type theory: terms, sizes of Π and Σ, transport, the swap of two names, open loops', () => {
  const { EDGES, GIVEN, PATHS, apply, carry, shape, sizes, swapped, typeName } = TYPE;
  // All terms that can be built in four rounds: none has type A, and C and g (g (f a)) are reached.
  let all = GIVEN.slice(); for (let i = 0; i < 4; i++) { const more = all.flatMap((x) => all.map((y) => apply(x, y)).filter(Boolean)); all = [...new Map([...all, ...more].map((x) => [x.s, x])).values()].slice(0, 400); } assert.deepEqual(all.filter((x) => x.t === 'A').map((x) => x.s), ['a']); assert.ok(all.some((x) => x.t === 'C' && x.s === 'h a (f a)')); assert.ok(all.some((x) => x.t === 'B' && x.s === 'g (g (f a))')); assert.equal(typeName(GIVEN[3].t), 'A → B → C');
  const six = new Set(); for (let q = 0; q < 125; q++) { const n = [q % 5, Math.floor(q / 5) % 5, Math.floor(q / 25)], { pi, sigma } = sizes(n); assert.ok(!(pi && !sigma)); if (pi === 6 && sigma === 6) six.add([...n].sort().join()); } assert.deepEqual([...six], ['1,2,3']);
  // Back along a path undoes it; without r the point over a never changes; one round adds one.
  for (const s in PATHS) for (let x = 0; x < 3; x++) assert.deepEqual(carry(carry([PATHS[s].from, x], s), s + '-'), [PATHS[s].from, x]); const near = new Set(), todo = [[0, 0]]; while (todo.length) { const z = todo.pop(); if (near.has(z.join())) continue; near.add(z.join()); for (const s of ['p', 'q', 'p-', 'q-']) { const w = carry(z, s); if (w) todo.push(w); } } assert.deepEqual([...near].sort(), ['0,0', '1,0', '2,0']); assert.deepEqual(['p', 'q', 'r'].reduce(carry, [0, 0]), [0, 1]); assert.deepEqual(['r-', 'q-', 'p-'].reduce(carry, [0, 0]), [0, 2]);
  let same = 0; for (let q = 0; q < 16; q++) { const t = [0, 1, 2, 3].map((i) => (q >> i) & 1), u = swapped(t); assert.deepEqual(swapped(u), t); assert.equal(t[1] === t[2], u[1] === u[2]); if (t[0] === 1 && t.join() === u.join()) { same++; assert.ok(t[3] === 0 && t[1] !== t[2]); } } assert.equal(same, 2); assert.deepEqual(swapped([0, 0, 0, 1]), [0, 1, 1, 1]);
  for (let q = 0; q < 32; q++) for (const full of [false, true]) { const E = [0, 1, 2, 3, 4].map((i) => !!((q >> i) & 1)); if (full && !(E[0] && E[1] && E[2])) continue; const s = shape(E, full); assert.ok(s.loops >= 0 && s.pieces >= 1); if (q === 31) assert.equal(s.loops, full ? 1 : 2); if (E.filter(Boolean).length === 4 && s.pieces === 1 && full) assert.equal(s.loops, 0); } assert.equal(EDGES.length, 5);
});

test('computability: adding one, the diagonal, four programs, tiles, signs as numbers', () => {
  const { PROGRAMS, START, TILES, code, decode, other, step, trace, words } = MACHINE;
  for (let n = 0; n < 16; n++) { let r = START(n.toString(2).padStart(4, '0')); while (!r.done) r = step(r); assert.equal(parseInt(r.tape.join(''), 2), n + 1); assert.ok(r.steps <= 5); assert.equal(r.steps, 1 + [...n.toString(2).padStart(4, '0').matchAll(/1+$/g)].join('').length); }
  for (let q = 0; q < 200; q++) { const T = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => (((q + 3) * (5 * i + j + 7) * 7919) >> 4) % 2 === 1)), D = other(T); T.forEach((r, i) => assert.notEqual(D[i], r[i])); }
  assert.deepEqual(trace(0, 9).l, [8, 4, 2, 1]); assert.ok(trace(0, 3).end && trace(3, 7).end && !trace(3, 6).end); assert.ok(trace(1, 3).again && !trace(1, 2).again); const c = trace(2, 30); assert.ok(!c.end && !c.again && c.l.every((x) => x % 2 === 0)); assert.equal(PROGRAMS.length, 4);
  // All rows of tiles with at most 12 letters in each line.
  const found = {}; for (const set in TILES) { found[set] = []; const go = (row) => { const [u, l] = words(set, row); if (Math.max(u.length, l.length) > 12) return; if (row.length && u === l) found[set].push(row.join('')); const m = Math.min(u.length, l.length); if (u.slice(0, m) === l.slice(0, m)) TILES[set].forEach((_, i) => go([...row, i])); }; go([]); } assert.deepEqual(found, { one: ['10213'], two: [], three: ['1002'] }); for (const [u, l] of TILES.two) assert.ok(u.length > l.length);
  // Different rows have different numbers, and decode is the way back.
  const seen = new Set(), rec = (l) => { if (l.length) { const n = code(l); assert.ok(!seen.has(n)); seen.add(n); assert.deepEqual(decode(n), l); } if (l.length < 4) for (const s of [1, 2, 3, 4]) rec([...l, s]); }; rec([]); assert.equal(code([1, 3, 1]), 270); assert.deepEqual(decode(360), [3, 2, 1]); assert.equal(decode(100), null);
});

test('graph theory: pairs of graphs, roads, codes of trees, the house, crossings, greedy colouring, jobs', () => {
  const { CROWN, DRAWN, HOUSE, PAIRS, ROADS, TEAMS, agree, crossings, greedy, jobs, onCycle, treeOf, used } = NETWORK, { complete, components, cycle, degrees, edge, joined, neighbours, pieces } = GRAPHS;
  const orders = (l) => (l.length ? l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])) : [[]]), all = (n) => orders(Array.from({ length: n }, (_, i) => i));
  // The first and the third pair are isomorphic, the second is not; no pair agrees at the beginning.
  for (const [set, same] of [['one', true], ['two', false], ['three', true]]) { const { E, F, at, to } = PAIRS[set], n = at.length; assert.equal(to.length, n); assert.equal(E.length, F.length); assert.deepEqual(degrees(n, E).sort(), degrees(n, F).sort()); assert.ok(agree(E, F, all(n)[0]) < F.length); assert.equal(all(n).some((p) => agree(E, F, p) === F.length), same); }
  // Six vertices: how many graphs with the degrees of the goals.
  const six = complete([0, 1, 2, 3, 4, 5]); let two = 0, list = 0; for (let m = 0; m < 2 ** 15; m++) { const E = six.filter((_, i) => (m >> i) & 1), d = degrees(6, E); assert.equal(d.filter((x) => x % 2).length % 2, 0); if (d.every((x) => x === 2) && pieces(6, E) === 2) two++; if ([...d].sort().join('') === '122333') list++; } assert.equal(two, 10); assert.ok(list > 0);
  // The roads: one bridge; at least five are needed, and five never keep a cycle.
  assert.deepEqual(ROADS.filter((e) => !onCycle(6, ROADS, e)), [[4, 5]]); for (let m = 0; m < 256; m++) { const E = ROADS.filter((_, i) => (m >> i) & 1); if (E.length && pieces(6, E) === 1) { assert.ok(E.length >= 5); assert.equal(E.length > 5, E.some((e) => onCycle(6, E, e))); } }
  // Each code gives another tree, and the degree is one more than the number of times in the code.
  const trees = new Set(); for (let m = 0; m < 125; m++) { const c = [m % 5, Math.floor(m / 5) % 5, Math.floor(m / 25)], E = treeOf(c); assert.equal(E.length, 4); assert.equal(pieces(5, E), 1); degrees(5, E).forEach((x, i) => assert.equal(x, 1 + c.filter((y) => y === i).length)); trees.add(E.map(String).sort().join(' ')); } assert.equal(trees.size, 125); assert.deepEqual(treeOf([2, 2, 3]).map(String).sort(), ['0,2', '1,2', '2,3', '3,4']);
  // The house: 88 trails with a given direction, all between a and b; it has a Hamilton cycle.
  let trails = 0; const go = (w) => { if (used(w).length === 8) { trails++; assert.deepEqual([w[0], w[8]].sort(), [0, 1]); return; } for (const j of neighbours(5, HOUSE)[w[w.length - 1]]) if (!joined(used(w), w[w.length - 1], j)) go([...w, j]); }; for (let i = 0; i < 5; i++) go([i]); assert.equal(trails, 88);
  // Good drawings of the cube and of K5 without an edge; K3,3 always has a crossing (random places).
  assert.equal(crossings([[-2, -1.5], [2, -1.5], [2, 1.5], [-2, 1.5], [-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]], DRAWN.cube.E).length, 0); assert.equal(crossings([[0, -0.25], [0, 1.75], [-2, -1.5], [2, -1.5], [0, 0.5]], DRAWN.five.E).length, 0); for (const g of Object.values(DRAWN)) assert.ok(crossings(g.at, g.E).length > 0);
  let r = 7; const rand = (n) => { r = (r * 48271) % 2147483647; return r % n; }; for (let q = 0; q < 3000; q++) assert.ok(crossings(Array.from({ length: 6 }, () => [rand(23) / 4 - 2.75, rand(15) / 4 - 1.75]), DRAWN.three.E).length > 0); assert.equal(crossings([[0, 0], [1, 0], [2, 0]], [[0, 1], [0, 2]]).length, 1); assert.equal(crossings([[0, 0], [2, 0], [1, 0], [1, 1]], [[0, 1], [2, 3]]).length, 1);
  // All orders of the two rows need 2, 3 or 4 colours, and neighbours always differ.
  const seen = new Set(); for (const o of all(8)) { const c = greedy(8, CROWN, o); seen.add(Math.max(...c)); } assert.deepEqual([...seen].sort(), [2, 3, 4]); assert.ok(CROWN.every(([i, j]) => { const c = greedy(8, CROWN, [0, 4, 1, 5, 2, 6, 3, 7]); return c[i] !== c[j]; }));
  // The first team can be served, the second not, and there only one group is larger than its set of jobs.
  const best = (can) => Math.max(...all(4).map((p) => p.filter((j, i) => can[i].includes(j)).length)), short = (can) => Array.from({ length: 16 }, (_, m) => [0, 1, 2, 3].filter((i) => (m >> i) & 1)).filter((g) => jobs(can, g).length < g.length); assert.equal(best(TEAMS.first), 4); assert.equal(best(TEAMS.second), 3); assert.deepEqual(short(TEAMS.first), []); assert.deepEqual(short(TEAMS.second), [[0, 1, 3]]);
  assert.equal(components(5, cycle([0, 1, 2])).length, 5); assert.deepEqual(edge(3, 1), [1, 3]);
});

test('order theory: divisors, joins, the distributive law, chains that cover, subsets, Möbius values, fixed points', () => {
  const { POSETS, SETS, antichain, chain, climb, fixed, join, loose, meet, moebius, monotone, needless, order, size, sums, through, uppers } = ORDER;
  const subsets = (n) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (__, i) => i).filter((i) => (m >> i) & 1)), L = Object.fromEntries(Object.entries(POSETS).map(([k, p]) => [k, order(p.names.length, p.up)]));
  // The order of the divisors is divisibility, meets are gcd and joins lcm, and the pictures have no needless line and always go up.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a); for (const k of ['sixty', 'thirty', 'twelve']) { const v = POSETS[k].names.map(Number); v.forEach((a, i) => v.forEach((b, j) => { assert.equal(L[k][i][j], b % a === 0); assert.equal(v[meet(L[k], i, j)], gcd(a, b)); assert.equal(v[join(L[k], i, j)], (a * b) / gcd(a, b)); })); } for (const p of Object.values(POSETS)) { assert.deepEqual(needless(p.names.length, p.up), []); for (const [i, j] of p.up) assert.ok(p.at[i][1] < p.at[j][1]); }
  const S = subsets(12); assert.equal(Math.max(...S.filter((s) => chain(L.sixty, s)).map((s) => s.length)), 5); assert.equal(Math.max(...S.filter((s) => antichain(L.sixty, s)).map((s) => s.length)), 4); assert.equal(S.filter((s) => s.length === 4 && antichain(L.sixty, s)).length, 1);
  // Six points in four rows: all sets of lines.
  const level = [0, 1, 1, 2, 2, 3], lines = level.flatMap((a, i) => level.flatMap((b, j) => (a < b ? [[i, j]] : []))), full = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 5], [4, 5]], pairs = level.flatMap((_, i) => level.map((__, j) => [i, j])); assert.equal(lines.length, 13);
  const lattice = (T) => pairs.every(([i, j]) => join(T, i, j) >= 0 && meet(T, i, j) >= 0); assert.equal(full.filter((e) => lattice(order(6, full.filter((f) => f !== e)))).length, 4); assert.ok(!lattice(order(6, full)));
  for (const s of subsets(13)) { const T = order(6, s.map((i) => lines[i])), two = uppers(T, 1, 2).length > 1; if (two) assert.ok(s.length >= 4); if (T.every((r) => r[5]) && pairs.every(([i, j]) => meet(T, i, j) >= 0)) assert.ok(lattice(T)); }
  // The distributive law.
  for (const [k, n] of [['thirty', 0], ['diamond', 6], ['pentagon', 2]]) { const T = L[k], I = T.map((_, i) => i); assert.equal(I.flatMap((x) => I.flatMap((y) => I.filter((z) => meet(T, x, join(T, y, z)) !== join(T, meet(T, x, y), meet(T, x, z))))).length, n); }
  // Eight elements: three chains and four antichains are enough, and the longest chain is a bad beginning.
  const least = (good, all) => { const parts = subsets(8).filter((s) => s.length && good(L.rows, s)); const go = (rest) => { if (!rest.length) return 0; let b = 9; for (const p of parts) if (p.includes(rest[0]) && p.every((x) => rest.includes(x))) b = Math.min(b, 1 + go(rest.filter((x) => !p.includes(x)))); return b; }; return go(all); }, eight = [0, 1, 2, 3, 4, 5, 6, 7];
  assert.equal(least(chain, eight), 3); assert.equal(least(antichain, eight), 4); const long = subsets(8).filter((s) => s.length === 4 && chain(L.rows, s)); assert.deepEqual(long, [[0, 1, 4, 5]]); assert.equal(least(chain, eight.filter((i) => !long[0].includes(i))), 3); assert.ok(antichain(L.rows, [0, 3, 6]));
  // Families of subsets of a set with four elements: every antichain.
  let most = 0, mixed = 0; const grow = (F, k) => { if (F.length) { most = Math.max(most, F.length); const t = F.reduce((s, m) => s + through(m), 0); assert.ok(t <= 24); if (new Set(F.map(size)).size > 1) { mixed = Math.max(mixed, F.length); if (F.length === 4) assert.equal(t, 18); } } for (let i = k; i < 16; i++) if (loose([...F, SETS[i]])) grow([...F, SETS[i]], i + 1); }; grow([], 0); assert.deepEqual([most, mixed], [6, 4]); assert.deepEqual([0, 1, 3, 7, 15].map(through), [24, 6, 4, 6, 24]);
  assert.deepEqual(moebius(L.twelve).map((x) => x + 0), [1, -1, -1, 0, 1, 0]); assert.deepEqual(moebius(L.diamond), [1, -1, -1, -1, 2]); for (const k of ['twelve', 'diamond', 'thirty', 'sixty']) assert.ok(sums(L[k], moebius(L[k])).every((x, i) => x === (i ? 0 : 1)));
  // All maps on six numbers.
  for (let m = 0; m < 6 ** 6; m++) { const f = Array.from({ length: 6 }, (_, i) => Math.floor(m / 6 ** i) % 6); if (monotone(f)) { const F = fixed(f), l = climb(f); assert.ok(F.length > 0); assert.equal(l[l.length - 1], F[0]); } }
});

test('extremal combinatorics: triangles, groups, rectangles, colourings, families, removal', () => {
  const { CLOSED, PATTERNS, SETS, SEVEN, between, fits, full, inside, loose, pairs, rectangle, schur, size, triangles } = FORBIDDEN, { complete, joined } = GRAPHS;
  // All graphs with six vertices.
  assert.ok(SEVEN.length === 7 && full(6, SEVEN) && !triangles(6, SEVEN).length); const six = complete([0, 1, 2, 3, 4, 5]); let most = 0, small = 0; for (let m = 0; m < 2 ** 15; m++) { const E = six.filter((_, i) => (m >> i) & 1); if (E.length < 5 || triangles(6, E).length) continue; most = Math.max(most, E.length); if (E.length === 5 && full(6, E)) { small++; assert.ok([0, 1, 2, 3, 4, 5].some((v) => E.every((e) => e.includes(v)))); } } assert.equal(most, 9); assert.equal(small, 6);
  // Eight vertices in groups.
  const best = [0, 0, 0, 0, 0]; for (let m = 0; m < 4 ** 7; m++) { const g = [1]; for (let q = m, i = 1; i < 8; i++) { g.push((q % 4) + 1); q = Math.floor(q / 4); } const u = new Set(g).size; best[u] = Math.max(best[u], between(g).length); } assert.deepEqual(best, [0, 0, 16, 21, 24]);
  // All tables with four rows and four columns.
  let ones = 0, blocked = 99; for (let m = 0; m < 2 ** 16; m++) { const M = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (m >> (4 * i + j)) & 1)); if (rectangle(M)) continue; const n = M.flat().reduce((a, b) => a + b, 0); ones = Math.max(ones, n); assert.ok(M.reduce((s, r) => s + pairs(r.reduce((a, b) => a + b, 0)), 0) <= 6); if (n < blocked && M.every((r, i) => r.every((x, j) => x || rectangle(M.map((q, a) => q.map((y, b) => (a === i && b === j ? 1 : y))))))) blocked = n; } assert.deepEqual([ones, blocked], [9, 7]);
  // How many groups the three graphs need.
  const need = (E, n) => { for (let k = 1; ; k++) for (let m = 0; m < k ** n; m++) { const g = Array.from({ length: n }, (_, i) => (Math.floor(m / k ** i) % k) + 1); if (!inside(E, g).length) return k; } }; assert.deepEqual(['octa', 'five', 'wheel'].map((k) => need(PATTERNS[k].E, PATTERNS[k].at.length)), [3, 3, 4]);
  // Colourings without a sum in one colour.
  const colourings = (n, k) => { let c = [[]]; for (let i = 0; i < n; i++) c = c.flatMap((x) => Array.from({ length: k }, (_, j) => [...x, j + 1]).filter((y) => !schur(y))); return c.length; }; assert.deepEqual([colourings(4, 2), colourings(5, 2), colourings(13, 3), colourings(14, 3)], [2, 0, 18, 0]); assert.deepEqual(schur([1, 1]), [1, 1, 2]);
  // Families that cannot grow: with one, two, three, four or six sets.
  const sizes = new Set(); const grow = (F, k) => { if (F.length && !fits(F).length) { sizes.add(F.length); if (F.length === 2) assert.deepEqual(F.map(size).sort(), [1, 3]); } for (let i = k; i < 16; i++) if (loose([...F, SETS[i]])) grow([...F, SETS[i]], i + 1); }; grow([], 0); assert.deepEqual([...sizes].sort(), [1, 2, 3, 4, 6]);
  // The fewest edges to destroy all triangles.
  const fewest = (E) => { let b = 99; for (let m = 0; m < 2 ** E.length; m++) { const R = E.filter((_, i) => (m >> i) & 1); if (E.length - R.length < b && !triangles(6, R).length) b = E.length - R.length; } return b; }; assert.equal(triangles(6, CLOSED.book.E).length, 4); assert.equal(triangles(6, CLOSED.octa.E).length, 8); assert.deepEqual([fewest(CLOSED.book.E), fewest(CLOSED.octa.E)], [1, 4]); assert.ok(joined(CLOSED.book.E, 0, 1));
});

test('simplicial complexes: closed lists, h-vectors, one edge at a time, nerves of discs, shellings, monomials, bars', () => {
  const { RING, SETS, SEVEN, SQUARE, alive, allowed, bars, betti, common, differences, facets, lacking, meets, monomials, nerve, shape, size } = SIMPLEX;
  const subsets = (n) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (__, i) => i).filter((i) => (m >> i) & 1)), binom = (n, k) => (k < 0 || k > n ? 0 : k ? (binom(n - 1, k - 1) * n) / k : 1);
  // All lists of subsets of four points: two triangles need five edges, and without 12 there are at most 11 sets.
  let two = Infinity, most = 0; const big = SETS.filter((m) => size(m) > 1), one = SETS.filter((m) => size(m) === 1);
  for (const s of subsets(11)) { const F = [...one, ...s.map((i) => big[i])]; if (lacking(F).length) continue; const e = F.filter((m) => size(m) === 2).length; if (F.filter((m) => size(m) === 3).length === 2) two = Math.min(two, e); if (!F.includes(3)) most = Math.max(most, F.length); if (facets(F).join() === '8,7') assert.equal(F.length, 8); } assert.deepEqual([two, most], [5, 11]);
  // The scheme of differences is the definition of h.
  for (let a = 3; a < 9; a++) for (let b = 3; b < 19; b++) for (let c = 1; c < 13; c++) { const f = [1, a, b, c], h = differences([a, b, c])[4]; for (let k = 0; k < 4; k++) assert.equal(h[k], [0, 1, 2, 3].reduce((s, i) => s + (i > k ? 0 : (-1) ** (k - i) * binom(3 - i, k - i) * f[i]), 0)); if (h[0] === h[3] && h[1] === h[2]) assert.equal(c % 2, 0); if (h.join() === '1,0,0,0') assert.deepEqual([a, b, c], [3, 3, 1]); }
  assert.deepEqual(differences([6, 12, 8])[4], [1, 3, 3, 1]); assert.deepEqual(differences([5, 6, 2])[4], [1, 2, -1, 0]); assert.deepEqual(differences([3, 3])[3], [1, 1, 1]);
  // A square with its centre: each edge joins two pieces or makes a hole, each triangle fills one.
  for (const s of subsets(8)) { const E = s.map((i) => SQUARE.E[i]), ok = SQUARE.T.filter((t) => [[0, 1], [0, 2], [1, 2]].every(([i, j]) => E.some((e) => e[0] === t[i] && e[1] === t[j]))); for (const u of subsets(ok.length)) { const T = u.map((i) => ok[i]), [p, q] = shape(E, T); assert.equal(p - q, 5 - E.length + T.length); for (const e of SQUARE.E) if (!E.includes(e)) { const [x, y] = shape([...E, e], T); assert.ok((x === p - 1 && y === q) || (x === p && y === q + 1)); } for (const t of ok) if (!T.includes(t)) assert.deepEqual(shape(E, [...T, t]), [p, q - 1]); } }
  assert.deepEqual(betti(subsets(4).filter((s) => s.length && s.length < 4)), [1, 0, 1]);
  // Discs: Helly for many places, and the two rings that the goals ask for.
  let seed = 7; const next = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; }; for (let i = 0; i < 4000; i++) { const N = nerve(Array.from({ length: 4 }, () => [next(9) / 4 - 1, next(9) / 4 - 1])); if (N.filter((s) => s.length === 3).length === 4) assert.equal(N.filter((s) => s.length === 4).length, 1); }
  assert.ok(!common([[-0.75, -0.75], [0.75, -0.75], [0, 1]])); assert.ok(common([[-0.5, 0], [0.5, 0], [0, 0.5]])); assert.deepEqual(betti(nerve([[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75]])), [1, 1]);
  // All shellings of the seven triangles: the same numbers each time, never the inner triangle last, never stuck.
  let count = 0; const go = (o) => { if (o.length === 7) { count++; assert.notEqual(o[6], 6); assert.deepEqual([0, 1, 2, 3].map((k) => o.filter((t, i) => meets(o.slice(0, i), t).edges === k).length), [1, 3, 3, 0]); return; } const can = [0, 1, 2, 3, 4, 5, 6].filter((t) => !o.includes(t) && allowed(o, t)); assert.ok(can.length); for (const t of can) go([...o, t]); }; go([]); assert.equal(count, 528); const edges = new Set(SEVEN.T.flatMap(([a, b, c]) => [[a, b], [a, c], [b, c]].map(String))); assert.deepEqual(differences([6, edges.size, 7])[4], [1, 3, 3, 0]);
  // Monomials.
  for (const F of [[], [[0, 1]], [[0, 1], [1, 2]], [[0, 1], [0, 2], [1, 2]], [[0, 1], [0, 2], [1, 2], [0, 1, 2]]]) { const e = F.filter((s) => s.length === 2).length, t = F.length - e; for (let m = 1; m < 7; m++) assert.equal(monomials(m).filter((a) => alive(F, a)).length, 3 + e * (m - 1) + t * binom(m - 1, 2)); }
  // The hexagon and a free point at each place of the grid: no hole lasts longer than √3 − 1, and only the centre has none.
  const none = []; for (let x = -12; x < 13; x++) for (let y = 0; y < 9; y++) { const B = bars([...RING, [x / 4, y / 4]])[1]; if (!B.length) none.push([x / 4, y / 4]); for (const [a, b] of B) assert.ok(b - a < Math.sqrt(3) - 1 + 1e-6); } assert.deepEqual(none, [[0, 1]]); const [A, B] = bars([...RING, [2.5, 1]]); assert.equal(A.length, 7); assert.equal(B.length, 1); assert.ok(Math.abs(B[0][0] - 1) < 1e-9 && Math.abs(B[0][1] - Math.sqrt(3)) < 1e-9); assert.deepEqual(bars([[0, 0], [1, 0], [1, 1], [0, 1]])[1].map((b) => b.map((x) => x.toFixed(4))), [['1.0000', '1.4142']]);
});

test('codes: distances, checks, the Hamming code, lines modulo 5, zeros of cyclic codes, lost bits, lattices', () => {
  const { CHECKS, SENT, best, distance, flip, hits, kernel, lightest, orbit, packing, peel, run, syndrome, words } = CODE;
  const W5 = words(5), W7 = words(7), sum = (w) => w.reduce((a, b) => a + b, 0), O = Array(5).fill(0);
  for (const b of W5) for (const r of W5) { if (distance(O, b) === 5) assert.ok(Math.max(distance(O, r), distance(r, b)) >= 3); if (distance(O, b) === 2 && distance(O, r) === 3 && distance(r, b) === 3) assert.equal([0, 1, 2, 3, 4].filter((i) => b[i] === 0 && r[i] === 1).length, 2); }
  // All matrices with three rows and five columns: the distance is never 4 or more.
  const most = {}; for (let m = 0; m < 2 ** 15; m++) { const H = [0, 1, 2].map((i) => [0, 1, 2, 3, 4].map((j) => (m >> (5 * i + j)) & 1)), cols = [0, 1, 2, 3, 4].map((j) => H.map((r) => r[j]).join('')), d = cols.includes('000') ? 1 : new Set(cols).size < 5 ? 2 : 3; if (m % 7 === 0) { const C = kernel(H); assert.equal(sum(lightest(C)), d); most[d] = Math.max(most[d] ?? 0, C.length); } } assert.deepEqual(most, { 1: 32, 2: 16, 3: 4 });
  // The Hamming code: 16 words, each word is one step away or none; two errors lead to a wrong word.
  const C = W7.filter((w) => !syndrome(w)); assert.equal(C.length, 16); assert.equal(sum(lightest(C)), 3); for (const w of W7) { const s = syndrome(w); assert.equal(C.filter((c) => distance(c, w) <= 1).length, 1); if (s) assert.equal(syndrome(flip(w, s)), 0); } for (const c of C) for (let i = 1; i < 8; i++) for (let j = i + 1; j < 8; j++) { const w = flip(flip(c, i), j), s = syndrome(w); assert.ok(s && s !== i && s !== j); }
  // All lists of five values modulo 5: never two lines through four points; the first list has one good line.
  let three = 0; for (let m = 0; m < 5 ** 5; m++) { const r = [0, 1, 2, 3, 4].map((i) => Math.floor(m / 5 ** i) % 5), [p, q] = best(r); assert.ok(p < 4 || q < 4); if (q >= 3) three++; } assert.ok(three > 0); assert.equal(hits([1, 0, 0, 2, 4], 2, 1), 4); assert.ok(best([1, 0, 0, 2, 4])[1] < 4);
  // Cyclic codes of length 15 over the field with 16 elements, b^4 = b + 1: true distances and the bound.
  const E = [1]; for (let i = 1; i < 15; i++) { const x = E[i - 1] << 1; E.push(x & 16 ? x ^ 19 : x); } assert.equal(new Set(E).size, 15); const reps = [0, 1, 3, 5, 7]; assert.deepEqual(reps.map((i) => orbit(i).length), [1, 4, 4, 2, 4]); const W15 = words(15);
  for (let m = 0; m < 31; m++) { const T = reps.filter((_, i) => (m >> i) & 1), R = T.flatMap(orbit), bound = run(R)[1] + 1; if (15 - R.length >= 6) assert.ok(bound < 7); const D = W15.filter((w) => T.every((t) => w.reduce((s, x, i) => (x ? s ^ E[(i * t) % 15] : s), 0) === 0)); assert.equal(D.length, 2 ** (15 - R.length)); if (D.length > 1) assert.ok(sum(lightest(D)) >= bound); }
  for (let s = 0; s < 15; s++) assert.ok(new Set([0, 1, 2, 3, 4, 5].flatMap((i) => orbit((s + i) % 15))).size >= 10); assert.deepEqual(run([...orbit(1), ...orbit(3)]), [1, 4]);
  // Lost bits: one or two always come back; the stuck groups of three or four are codewords.
  for (const s of CHECKS) assert.equal(s.reduce((a, i) => a + SENT[i], 0) % 2, 0); for (const w of words(6)) { const L = [0, 1, 2, 3, 4, 5].filter((i) => w[i]), left = peel(L); if (L.length && L.length < 3) assert.equal(left.length, 0); if (L.length === 4 && left.length === 4) for (const s of CHECKS) assert.equal(s.filter((i) => L.includes(i)).length, 2); }
  for (let t = 40; t <= 140; t++) for (let l = 10; l <= 16; l++) assert.ok(packing(t, l / 10).part < 0.9069 + 1e-4); assert.ok(packing(60, 1).part > 0.9 && packing(130, 1).min < 1); assert.ok(Math.abs(packing(90, 1).part - Math.PI / 4) < 1e-9);
});

test('model theory: closed sets, separating sentences, partners, types, chains in k rounds, polynomials modulo 5', () => {
  const { ABOVE, BELOW, NEEDS, ORDERS, alike, answer, crossings, lacking, shift, split, values } = MODEL;
  const subsets = (n) => Array.from({ length: 2 ** n - 1 }, (_, m) => Array.from({ length: n }, (__, i) => i).filter((i) => ((m + 1) >> i) & 1)), closed = (k) => subsets(12).filter((S) => !lacking(k, S).length);
  assert.deepEqual(closed('next').map((S) => S.length), [12]); assert.deepEqual(closed('plus').map((S) => S.length).sort((a, b) => a - b), [1, 2, 3, 4, 6, 12]); assert.deepEqual(closed('plus').filter((S) => S.includes(6) && S.includes(8)).map((S) => S.length).sort((a, b) => a - b), [6, 12]);
  assert.deepEqual(closed('twice').filter((S) => S.length === 3).map(String).sort(), ['0,3,6', '0,4,8', '0,6,9', '10,4,8', '2,4,8'].map((s) => s.split(',').map(Number).sort((a, b) => a - b).join()).sort()); assert.deepEqual(NEEDS.twice([7]), [2]);
  // The orders: only ℤ and [0, 1] differ in all four sentences, ℚ and ℝ in none.
  const P = ORDERS.flatMap((_, i) => ORDERS.flatMap((__, j) => (i < j ? [[i, j, split(i, j).length]] : []))); assert.deepEqual(P.filter((p) => p[2] === 4), [[1, 4, 4]]); assert.deepEqual(P.filter((p) => !p[2]), [[2, 3, 0]]);
  // Partners: possible on the two dense grids, never on the whole numbers with 0 and 1 fixed.
  const places = (o) => Array.from({ length: 13 }, (_, i) => (i - 6) / 2).filter((x) => o.ok(x)), search = (o, b) => (b.length === 5 ? !crossings(ABOVE, b).length : places(o).some((x) => !b.includes(x) && search(o, [...b, x]))); for (const [k, r] of [['gap', true], ['short', true], ['whole', false]]) { assert.equal(search(BELOW[k], BELOW[k].from.slice(0, BELOW[k].fixed)), r); assert.ok(BELOW[k].from.every(BELOW[k].ok)); assert.ok(crossings(ABOVE, BELOW[k].from).length); }
  // Types: an increasing map exists exactly inside one gap, it keeps the parameters and sends x to y.
  const L = Array.from({ length: 13 }, (_, i) => (i - 6) / 2); for (const A of [[], [2], [0], [-2, 0], [0, 2], [-2, 0, 2]]) { const seen = []; for (const x of L) { if (!seen.some((y) => shift(A, x, y))) seen.push(x); for (const y of L) { const f = shift(A, x, y), cell = (t) => A.map((a) => Math.sign(t - a)).join(); assert.equal(!!f, cell(x) === cell(y)); if (f) { assert.ok(Math.abs(f(x) - y) < 1e-9); for (const a of A) assert.equal(f(a), a); for (let t = -4; t < 4; t += 0.25) assert.ok(f(t) < f(t + 0.25)); } } } assert.equal(seen.length, 2 * A.length + 1); }
  // Chains: the rule against a full search of the game, and the answers of the figure.
  const memo = new Map(), dup = (k, m, n) => { if (!k) return true; const key = [k, m, n].join(); if (!memo.has(key)) { const one = (a, b) => Array.from({ length: a }, (_, p) => p).every((p) => Array.from({ length: b }, (_, q) => q).some((q) => dup(k - 1, p, q) && dup(k - 1, a - 1 - p, b - 1 - q))); memo.set(key, one(m, n) && one(n, m)); } return memo.get(key); }; for (let k = 1; k < 5; k++) for (let m = 0; m < 18; m++) for (let n = 0; n < 18; n++) assert.equal(alike(k, m, n), dup(k, m, n));
  const wins = (k, m, n, A = [], B = []) => A.length < k && [[A, B, m, n, true], [B, A, n, m, false]].some(([p, q, a, b, up]) => Array.from({ length: a }, (_, x) => x).some((x) => { if (p.includes(x)) return false; const y = answer(p, q, a, b, x, k - A.length - 1); return y === null || (up ? wins(k, m, n, [...A, x], [...B, y]) : wins(k, m, n, [...A, y], [...B, x])); })); for (let k = 1; k < 4; k++) for (let m = 1; m < 6; m++) for (let n = 1; n < 6; n++) assert.equal(wins(k, m, n), !alike(k, m, n));
  // All polynomials a x³ + b x² + c x modulo 5.
  let three = 0; for (let m = 0; m < 125; m++) { const v = values([m % 5, Math.floor(m / 5) % 5, Math.floor(m / 25)]), n = new Set(v).size; if (n === 3) three++; assert.equal(n === 5, [0, 1, 2, 3, 4].every((y) => v.includes(y))); } assert.ok(three > 0); assert.equal(new Set(values([1, 0, 0])).size, 5); assert.equal(new Set(values([0, 1, 0])).size, 3);
});

test('forcing: dense sets, filters and antichains in the tree, forced statements, old sequences, rows, promises', () => {
  const { FUNS, NODES, OLD, SAYS, SETS, apart, below, clashes, differs, least, together } = FORCING;
  const upTo = (n) => { const L = ['']; for (const p of L) if (p.length < n) L.push(p + '0', p + '1'); return L; }, S = upTo(9); assert.deepEqual(upTo(3), NODES);
  assert.ok(S.some((p) => p.startsWith('010') && SETS[0].has(p))); assert.ok(S.some((p) => p.startsWith('011') && SETS[0].has(p) && SETS[1].has(p))); assert.ok(!S.some((p) => p.startsWith('011') && SETS[2].has(p))); for (const p of upTo(4)) for (const i of [0, 1]) assert.ok(SETS[i].has(p + '11100000'));
  // Filters are the paths from the top, antichains have at most eight elements.
  let filters = 0, most = 0, five = 0; const with101 = [];
  for (let m = 1; m < 2 ** 15; m++) { const F = NODES.filter((_, i) => (m >> i) & 1), ok = !below(F).length && !clashes(F).length; if (ok) { filters++; const top = F[F.length - 1]; assert.equal(F.length, top.length + 1); if (F.includes('101')) with101.push(F); assert.ok(!(F.includes('10') && F.includes('11'))); }
    if (clashes(F).length === (F.length * (F.length - 1)) / 2) { most = Math.max(most, F.length); if (F.length === 5 && NODES.every((q) => F.some((p) => together(p, q)))) five++; } }
  assert.equal(filters, 15); assert.equal(most, 8); assert.ok(five > 0); assert.deepEqual(with101, [['', '1', '10', '101']]);
  // A statement about bits is forced exactly if all long extensions agree; the two others are true or false on a dense set.
  for (const p of upTo(6)) for (const i of [0, 1, 4]) { const long = upTo(8).filter((q) => q.length === 8 && q.startsWith(p)).map((q) => SAYS[i].force(q)), T = long.includes(true), F = long.includes(false); assert.equal(SAYS[i].force(p), T && F ? null : i === 1 && p.length < 9 && long.includes(null) ? null : T); }
  assert.equal(SAYS[2].force(''), true); assert.equal(SAYS[3].force(''), false); assert.ok(upTo(4).filter((p) => p.length < 4).every((p) => SAYS.some((s) => s.force(p) === null))); assert.ok(SAYS.every((s) => s.force('1000') !== null)); assert.ok(SAYS.some((s) => s.force('0000') === null));
  // The old sequences: four strings with three bits are free, none with two.
  const free = (n) => upTo(n).filter((p) => p.length === n && OLD.every((s) => differs(p, s) >= 0)).length; assert.equal(free(3), 4); assert.equal(free(2), 0); assert.equal(differs('01', '0010110'), 1);
  // Rows: four cells never separate all three rows, three cells separate at most two pairs.
  let best = [0, 0, 0, 0, 0, 0]; for (let m = 0; m < 3 ** 9; m++) { const g = [0, 1, 2].map((r) => [0, 1, 2].map((c) => [null, 0, 1][Math.floor(m / 3 ** (3 * r + c)) % 3])), n = g.flat().filter((x) => x !== null).length, k = [[0, 1], [0, 2], [1, 2]].filter(([i, j]) => apart(g, i, j)).length; if (n < 6) best[n] = Math.max(best[n], k); } assert.deepEqual(best, [0, 0, 1, 2, 2, 3]);
  // Promises: all three can be kept with values up to 5; f₁ asks for 4 at the place 4.
  for (let n = 0; n < 7; n++) { assert.ok(least([0, 1, 2], n) <= 5); assert.ok(FUNS.every((f) => f[n] < least([0, 1, 2], n))); } assert.equal(least([0], 4), 4); assert.equal(least([], 5), 0);
});

test('Ramsey theory: triangles, the split of the neighbours, circles, homogeneous sets, progressions, lines of words', () => {
  const { PAIRS, RULES, full, group, lines, progressions, triangles } = RAMSEY;
  const pairs = (n) => Array.from({ length: n }, (_, i) => i).flatMap((i) => Array.from({ length: n - i - 1 }, (_, j) => String(i) + (i + j + 1))), all = (n) => Array.from({ length: 2 ** pairs(n).length }, (_, m) => triangles(n, pairs(n).filter((__, i) => (m >> i) & 1)).length);
  const five = all(5), six = all(6); assert.equal(five.filter((x) => !x).length, 12); assert.equal(Math.min(...six), 2);
  // Splits: 3 red of 9 points, none of 10, 8 red of 17 points, none of 18, at most 13 points for R(3, 5).
  const out = (k, n) => Array.from({ length: n }, (_, r) => r).filter((r) => r < PAIRS[k].red && n - 1 - r < PAIRS[k].blue); assert.deepEqual(out('a', 9), [3]); assert.deepEqual(out('a', 10), []); assert.deepEqual(out('b', 17), [8]); assert.deepEqual(out('b', 18), []); assert.deepEqual(out('c', 13), [4]); assert.deepEqual(out('c', 14), []);
  const D = (n) => Array.from({ length: 2 ** Math.floor(n / 2) }, (_, m) => Array.from({ length: Math.floor(n / 2) }, (__, i) => i + 1).filter((d) => (m >> (d - 1)) & 1)), good = (n, s, t) => D(n).filter((d) => group(n, d, true).length < s && group(n, d, false).length < t).map(String);
  assert.deepEqual(good(8, 3, 4).sort(), ['1,4', '3,4']); assert.deepEqual(good(9, 3, 4), []); assert.deepEqual(good(17, 4, 4).sort(), ['1,2,4,8', '3,5,6,7']);
  // Homogeneous sets among 1 to 16.
  const most = (red) => { let b = 0; const go = (c, f) => { b = Math.max(b, c.length); for (let i = f; i < 17; i++) if (c.every((x) => red(x, i))) go([...c, i], i + 1); }; go([], 1); return b; }; assert.equal(most(RULES.digits.red), 8); assert.equal(most((i, j) => !RULES.digits.red(i, j)), 5); assert.ok(most((i, j) => !RULES.prime.red(i, j)) >= 8);
  const col = (n) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (__, i) => !((m >> i) & 1))); assert.equal(col(8).filter((c) => !progressions(c).length).length, 6); const nine = col(9).map((c) => progressions(c).length); assert.equal(Math.min(...nine), 1);
  assert.equal(lines(3).length, 7); assert.equal(lines(2).length, 5); assert.ok(col(4).every((c) => full(2, c).length)); assert.ok(col(9).some((c) => !full(3, c).length && c[2] && c[4] && c[6])); for (const L of lines(3)) assert.equal(L[1] - L[0], L[2] - L[1]);
  // The block argument: 325 numbers; three colours on six points without a triangle.
  const K = (i, j) => (i < 3 !== j < 3 ? 0 : (i % 3) + (j % 3) === 1 ? 1 : 2); for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) for (let k = j + 1; k < 6; k++) assert.ok(!(K(i, j) === K(j, k) && K(i, j) === K(i, k)));
});

test('algebraic combinatorics: standard and semistandard tableaux, hooks, symmetric polynomials, insertion, the diagrams up to 5', () => {
  const { CUBES, hooks, insert, partitions, semi, smaller, standard, symmetric, weight } = TABLEAU;
  const grow = (p) => (p.length ? smaller(p).reduce((a, q) => a + grow(q), 0) : 1); for (let n = 1; n < 9; n++) { const L = partitions(n); assert.equal(L.length, [1, 2, 3, 5, 7, 11, 15, 22][n - 1]); for (const p of L) assert.equal(standard(p), grow(p)); assert.equal(L.reduce((a, p) => a + standard(p) ** 2, 0), [1, 2, 6, 24, 120, 720, 5040, 40320][n - 1]); }
  assert.deepEqual(hooks([3, 2, 1]), [[5, 3, 1], [3, 1], [1]]);
  const field = Array.from({ length: 17 }, (_, n) => partitions(n)).flat().filter((p) => p.length < 5 && (p[0] ?? 0) < 5); assert.deepEqual(field.filter((p) => standard(p) === 5).map(String).sort(), ['2,2,1', '2,2,2', '3,2', '3,3']); assert.deepEqual(partitions(6).filter((p) => standard(p) >= 16).map(String), ['3,2,1']); assert.equal(Math.max(...partitions(4).map(standard)), 3);
  // Symmetric polynomials: 1, 3, 4, 6, 7, 9 or 10 monomials.
  const sizes = new Set(); for (let m = 0; m < 1024; m++) { const c = CUBES.map((_, i) => (m >> i) & 1); if (symmetric(c)) sizes.add(c.reduce((a, b) => a + b, 0)); } assert.deepEqual([...sizes].sort((a, b) => a - b), [0, 1, 3, 4, 6, 7, 9, 10]);
  const product = CUBES.map(() => 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const e = [1, 1, 1]; e[j]--; e[i]++; product[CUBES.findIndex((x) => String(x) === String(e))]++; } assert.deepEqual(product, [0, 1, 1, 1, 3, 1, 0, 1, 1, 0]);
  const all = [1, 2, 3].flatMap((a) => [1, 2, 3].flatMap((b) => [1, 2, 3].map((c) => [a, b, c]))).filter(semi); assert.equal(all.length, 8); assert.equal(all.filter((t) => t[0] === 1).length, 6); assert.deepEqual(CUBES.map((_, i) => all.filter((t) => weight(t) === i).length), [0, 1, 1, 1, 2, 1, 0, 1, 1, 0]);
  // Insertion: a pairing, the longest increasing and decreasing parts, P = Q for involutions.
  const perms = (L) => (L.length ? L.flatMap((x, i) => perms([...L.slice(0, i), ...L.slice(i + 1)]).map((p) => [x, ...p])) : [[]]), longest = (w, up) => { const l = w.map(() => 1); w.forEach((x, i) => { for (let j = 0; j < i; j++) if (up ? w[j] < x : w[j] > x) l[i] = Math.max(l[i], l[j] + 1); }); return Math.max(...l); };
  for (let n = 1; n < 7; n++) { const seen = new Set(); for (const w of perms(Array.from({ length: n }, (_, i) => i + 1))) { const { P, Q } = insert(w); seen.add(JSON.stringify([P, Q])); assert.deepEqual(P.map((r) => r.length), Q.map((r) => r.length)); assert.equal(P[0].length, longest(w, true)); assert.equal(P.length, longest(w, false)); assert.equal(JSON.stringify(P) === JSON.stringify(Q), w.every((x, i) => w[x - 1] === i + 1)); for (const T of [P, Q]) T.forEach((r, i) => r.forEach((v, j) => { assert.ok(!j || r[j - 1] < v); assert.ok(!i || T[i - 1][j] < v); })); } assert.equal(seen.size, [1, 2, 6, 24, 120, 720][n - 1]); }
  assert.deepEqual(insert([3, 1, 4, 6, 5, 2]).P[0], [1, 2, 5]);
  assert.deepEqual(partitions(4).filter((p) => smaller(p).length === 1 && standard(p) > 1).map(String), ['2,2']); assert.deepEqual([1, 2, 3, 4, 5].flatMap((n) => partitions(n)).filter((p) => standard(p) === 6).map(String), ['3,1,1']); assert.ok(partitions(5).every((p) => smaller(p).length < 3));
});

test('polytopes: regions, cut cubes, the formula of Pick, enlarged polygons, negative factors, the rows of the series', () => {
  const { HALVES, SHAPES, bounded, covers, ehrhart, lattice, region, scaled, table } = POLYTOPE;
  const sets = Array.from({ length: 64 }, (_, m) => [0, 1, 2, 3, 4, 5].filter((i) => (m >> i) & 1)), size = (S) => new Set(region(S).map((p) => p.map((x) => x.toFixed(6)).join())).size;
  for (const S of sets) { assert.equal(region(S).length, size(S)); for (const p of region(S)) for (const i of S) assert.ok(HALVES[i].h[0] * p[0] + HALVES[i].h[1] * p[1] <= HALVES[i].h[2] + 1e-9); }
  const has = (n, c) => sets.some((S) => S.length === n && bounded(S) && region(S).length === c); assert.ok(has(5, 5)); assert.ok(has(3, 3)); assert.ok(!has(3, 4)); assert.ok(!sets.some((S) => S.length < 5 && bounded(S) && region(S).length === 5)); assert.ok(!sets.some((S) => S.length < 3 && bounded(S)));
  // All lattice triangles of the figure, up to translation of one corner class: Pick's formula, and the goals.
  const Z = Array.from({ length: 35 }, (_, i) => [(i % 7) - 3, Math.floor(i / 7) - 2]); const seen = new Set(); for (let i = 0; i < 35; i++) for (let j = i + 1; j < 35; j++) for (let l = j + 1; l < 35; l++) { const L = lattice([Z[i], Z[j], Z[l]]); if (!L.two) continue; assert.equal(L.two, 2 * L.I + L.B - 2); if (L.I === 0 && L.B === 3) assert.equal(L.two, 1); seen.add(L.I + ',' + L.B); } assert.ok(seen.has('1,3')); assert.ok(seen.has('0,8'));
  // Enlarged polygons and the points inside.
  for (const k of Object.keys(SHAPES)) for (let t = 1; t < 7; t++) { const l = lattice(scaled(k, t)); assert.equal(l.I + l.B, ehrhart(k, t)); assert.equal(l.I, ehrhart(k, -t)); let n = 0; for (let x = -1; x < 14; x++) for (let y = -1; y < 14; y++) if (covers(scaled(k, t), [x, y])) n++; assert.equal(n, l.I + l.B); }
  const at = (k) => [1, 2, 3, 4, 5, 6].map((t) => ehrhart(k, t)); assert.deepEqual(at('a'), [3, 6, 10, 15, 21, 28]); assert.deepEqual(at('b'), at('c')); assert.equal(at('b')[4], 36); assert.ok([-4, -3, -2, -1, 0, 1, 2, 3, 4].every((t) => ehrhart('d', t) > 0)); assert.equal(ehrhart('d', -3), 10); assert.equal(ehrhart('a', -2), 0);
  // The series: h* = (1, I + B − 3, I).
  const P5 = lattice([[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1]]); assert.deepEqual([P5.two, P5.I, P5.B], [5, 1, 5]); for (const k of Object.keys(SHAPES)) { const l = lattice(SHAPES[k].Q); assert.deepEqual(table(l.I + l.B - 3, l.I).sum, [0, 1, 2, 3, 4].map((t) => ehrhart(k, t))); }
  // Reeve's tetrahedra for t = 1 and 2.
  for (const r of [1, 2, 3, 7, 13]) for (const t of [1, 2, 3]) { let n = 0; for (let z = 0; z <= r * t; z++) for (let x = 0; x <= t; x++) for (let y = 0; y <= t; y++) { const c = z / r; if (x - c >= -1e-9 && y - c >= -1e-9 && x - c + (y - c) + c <= t + 1e-9) n++; } assert.equal(n, Math.round((r * t ** 3) / 6 + t * t + ((12 - r) * t) / 6 + 1)); }
});

test('matroids: getting stuck, exchange, pairs of vectors, closures, the dual graph, the greedy choice, the table of subsets', () => {
  const { HOUSE, K4, KITE, RULES, TABLE, WHEEL, addable, allowed, best, closure, forest, freePairs, free, greedy, rank, subsets, total } = MATROID;
  const matroid = (ok, n) => { const F = subsets(n).filter(ok); return F.every((I) => F.every((J) => I.length >= J.length || J.some((e) => !I.includes(e) && ok([...I, e].sort())))); };
  assert.ok(matroid(RULES.g, 5)); assert.ok(!matroid(RULES.p, 5)); assert.ok(matroid((S) => allowed('t', S), 3)); assert.ok(!matroid((S) => allowed('p', S), 3));
  for (const S of subsets(5)) { if (RULES.g(S) && !addable('g', S).length) assert.equal(S.length, 3); } assert.ok(subsets(5).some((S) => S.length === 2 && RULES.p(S) && !addable('p', S).length));
  // Exchange: each blue edge can be replaced by some orange edge, but not by all of them.
  const { n, E, blue, orange } = WHEEL; assert.ok(forest(n, E, blue)); assert.ok(forest(n, E, orange)); const fits = (x) => orange.filter((y) => forest(n, E, [...blue.filter((i) => i !== x), y])); assert.ok(blue.every((x) => fits(x).length > 0)); assert.deepEqual(fits(3), [6, 7]);
  // Four different vectors.
  const Z = Array.from({ length: 63 }, (_, i) => [(i % 9) - 4, Math.floor(i / 9) - 3]), near = Z.filter(([x, y]) => Math.abs(x) < 3 && Math.abs(y) < 3), seen = new Set(); for (const a of near) for (const b of near) for (const c of near) { if (a === b || b === c || a === c) continue; for (const e of near.slice(0, 13)) if (e !== a && e !== b && e !== c && [a, b, c, e].every((v) => v[0] || v[1])) seen.add(freePairs([a, b, c, e])); if (!free(a, b) && !free(b, c) && free(a, c)) assert.deepEqual(b, [0, 0]); } assert.deepEqual([...seen].sort(), [0, 3, 4, 5, 6]);
  // Closures and flats of the complete graph on four points.
  const cl = subsets(6).map((S) => closure(4, K4.E, S)), flats = new Set(cl.map(String)); assert.equal(flats.size, 15); assert.deepEqual([...new Set(cl.map((c) => c.length))].sort(), [0, 1, 2, 3, 6]);
  for (const S of subsets(6)) assert.deepEqual(closure(4, K4.E, S), K4.E.map((_, i) => i).filter((i) => rank(4, K4.E, [...new Set([...S, i])]) === rank(4, K4.E, S)));
  // Blue without a cycle exactly if orange is connected, and the other way round.
  for (const S of subsets(7)) { const O = [0, 1, 2, 3, 4, 5, 6].filter((i) => !S.includes(i)); assert.equal(forest(5, HOUSE.E, S), rank(4, HOUSE.D, O) === 3); assert.equal(rank(5, HOUSE.E, S) === 4, forest(4, HOUSE.D, O)); if (S.length >= 4 && !forest(4, HOUSE.D, O)) assert.ok(!forest(5, HOUSE.E, S)); }
  // Greedy is right for the triangle, and not for the row.
  let wrong = 0; for (let a = 1; a < 8; a++) for (let b = 1; b < 8; b++) for (let c = 1; c < 8; c++) { const w = [a, b, c]; assert.equal(total(w, greedy('t', w)), a + b + c - Math.min(a, b, c)); assert.equal(total(w, best('t', w)), a + b + c - Math.min(a, b, c)); assert.equal(total(w, best('p', w)), Math.max(b, a + c)); wrong += +(total(w, greedy('p', w)) < total(w, best('p', w))); } assert.ok(wrong > 0);
  // The table, the polynomial and the colourings.
  assert.deepEqual(TABLE, [[8, 5, 1], [10, 2, 0], [5, 0, 0], [1, 0, 0]]); const T = (x, y) => TABLE.flatMap((r, m) => r.map((c, e) => c * (x - 1) ** m * (y - 1) ** e)).reduce((p, q) => p + q);
  for (let x = -3; x < 4; x++) for (let y = -3; y < 4; y++) assert.equal(T(x, y), x ** 3 + 2 * x ** 2 + x + 2 * x * y + y + y ** 2); for (let k = 0; k < 7; k++) assert.equal(k * T(1 - k, 0) + k * (k - 1) * (k - 2) ** 2, 0);
  assert.ok(KITE.E.length === 5);
});

test('partitions: mirror images, joining and cutting, the move of Franklin, the triple product, remainders, the eta function', () => {
  const { counts, different, eta, franklin, joined, loose, mirror, roomy } = PARTITION; const sum = (v) => v.reduce((a, b) => a + b, 0);
  const all = (n, max = n) => (n ? Array.from({ length: Math.min(n, max) }, (_, i) => i + 1).flatMap((a) => all(n - a, a).map((L) => [a, ...L])) : [[]]), p = counts(200);
  for (let n = 0; n < 16; n++) { const A = all(n); assert.equal(A.length, p[n]); assert.equal(A.filter(different).length, A.filter((L) => L.every((x) => x % 2)).length); for (const L of A) { assert.deepEqual(mirror(mirror(L)), L); assert.equal(sum(mirror(L)), n); } }
  assert.equal(p[100], 190569292); assert.equal(p[200], 3972999029388); assert.ok(all(9).every((L) => L.length !== 3 || mirror(L)[0] <= 3)); assert.equal(all(8).filter((L) => String(L) === String(mirror(L))).length, 2); assert.deepEqual(roomy([3, 3, 1], 6, 6), [0, 2, 3]); assert.deepEqual(loose([3, 3, 1]), [1, 2]); assert.equal(all(7).filter((L) => L.length <= 2).length, 4);
  // Joining and cutting from 3+3+3+1+1+1.
  const seen = new Set(), todo = [[3, 3, 3, 1, 1, 1]]; while (todo.length) { const L = todo.pop(); if (seen.has(String(L))) continue; seen.add(String(L)); assert.ok(L.length <= 8); for (const x of L) for (const m of ['j', 's']) { const M = joined(L, x, m); if (M) todo.push(M); } } assert.deepEqual([...seen].filter((s) => different(s.split(','))), ['6,3,2,1']);
  // Franklin's move goes back and forth, and fails exactly for the pentagonal numbers.
  const E = [1]; for (let n = 1; n < 24; n++) { const D = all(n).filter(different), stay = D.filter((L) => !franklin(L).to); for (const L of D) { const M = franklin(L).to; if (!M) continue; assert.ok(different(M) && sum(M) === n && Math.abs(M.length - L.length) === 1); assert.deepEqual(franklin(M).to, L); } assert.equal(stay.length, [1, 2, 5, 7, 12, 15, 22].includes(n) ? 1 : 0); E.push(D.reduce((a, L) => a + (L.length % 2 ? -1 : 1), 0)); } assert.equal(E[15], -1); assert.equal(all(15).filter(different).length, 27);
  // Above and below: difference c and sum c² + 2n in p(n) ways.
  const C = {}; const odd = Array.from({ length: 10 }, (_, i) => 2 * i + 1); for (let a = 0; a < 1024; a++) { const s = sum(odd.filter((_, i) => (a >> i) & 1)); if (s > 21) continue; for (let b = 0; b < 1024; b++) { const t = s + sum(odd.filter((_, i) => (b >> i) & 1)); if (t > 20) continue; const c = a.toString(2).replace(/0/g, '').length - b.toString(2).replace(/0/g, '').length; C[c + ',' + t] = (C[c + ',' + t] ?? 0) + 1; } } for (const c of [-3, -2, -1, 0, 1, 2, 3]) for (let n = 0; c * c + 2 * n <= 20; n++) assert.equal(C[c + ',' + (c * c + 2 * n)], p[n]); assert.ok(Object.keys(C).every((k) => { const [c, t] = k.split(',').map(Number); return t >= c * c && (t - c * c) % 2 === 0; }));
  // Ramanujan, and the proof for 5.
  for (const [l, b] of [[5, 4], [7, 5], [11, 6], [25, 24], [49, 47]]) for (let n = b; n <= 200; n += l) assert.equal(p[n] % l, 0); for (let b = 0; b < 13; b++) assert.notEqual(p[b] % 13, 0); for (const l of [5, 7, 11]) for (let c = 0; c < l; c++) if ([0, 1, 2, 3, 4, 5].every((r) => p[r * l + c] % l === 0)) assert.equal(c, { 5: 4, 7: 5, 11: 6 }[l]);
  for (let k = -9; k < 9; k++) for (let j = 0; j < 9; j++) { const s = (k * (3 * k + 1)) / 2 + (j * (j + 1)) / 2; assert.equal(2 * (k + 1) ** 2 + (2 * j + 1) ** 2, 8 * (s + 1) - 10 * k * k - 5); if (s % 5 === 4) assert.equal((2 * j + 1) % 5, 0); }
  const cube = [1, ...Array(29).fill(0)]; for (let m = 1; m < 30; m++) for (let r = 0; r < 3; r++) for (let i = 29; i >= m; i--) cube[i] -= cube[i - m]; for (let i = 0; i < 30; i++) { const j = (Math.sqrt(8 * i + 1) - 1) / 2; assert.equal(cube[i], Number.isInteger(j) ? (-1) ** j * (2 * j + 1) : 0); }
  // The symmetry, the discriminant and the growth.
  for (let u = 0; u <= 3; u += 0.25) { const h = (x, w) => 2 ** (x / 4) * eta(2 ** x, w); assert.ok(Math.abs(h(u, true) - h(-u, true)) < 1e-9); if (u === 3) { assert.ok(h(3, false) - h(-3, false) > 1); assert.ok(h(3, true) < 0.5); } }
  const D = [1, 0, 0, 0]; for (let m = 1; m < 4; m++) for (let r = 0; r < 24; r++) for (let i = 3; i >= m; i--) D[i] -= D[i - m]; assert.deepEqual(D, [1, -24, 252, -1472]);
  const hr = (n) => Math.exp(Math.PI * Math.sqrt((2 * n) / 3)) / (4 * n * Math.sqrt(3)); assert.equal(hr(10).toFixed(1), '48.1'); assert.equal(Math.round(hr(100)), 199280893); assert.equal((hr(100) / p[100]).toFixed(3), '1.046'); assert.equal((hr(1000) / 2.4061467864e31).toFixed(3), '1.014'); assert.ok(p.every((v, n) => n === 0 || v < Math.exp(Math.PI * Math.sqrt((2 * n) / 3))));
});

test('designs: the missing block, the inequality of Fisher, the plane of order 3, orthogonal squares, codewords, four days', () => {
  const { DAYS, LINES, PLANE, different, dot, latin, line, nim, pairs, square, together } = DESIGN; const seven = [1, 2, 3, 4, 5, 6, 7], triples = seven.flatMap((a) => seven.flatMap((b) => seven.filter((c) => a < b && b < c).map((c) => [a, b, c])));
  const fair = (B, v) => pairs(v).every(([x, y]) => together(B, x, y) === 1); assert.ok(fair(LINES, seven)); assert.ok(LINES.every((l) => nim(l) === 0));
  for (const skip of [3, 6]) assert.deepEqual(triples.filter((t) => fair([...LINES.filter((_, i) => i !== skip), t], seven)), [[...LINES[skip]].sort()]); assert.ok(!triples.some((t) => fair([...LINES.filter((_, i) => i !== 3 && i !== 6), t], seven))); assert.ok(pairs([1, 2, 4]).every(([x, y]) => together(LINES.slice(0, 6), x, y) === 1));
  // Fisher for four points: three blocks are not enough, four are.
  const table = (b) => { let n = 0; for (let m = 0; m < 1 << (4 * b); m++) { const N = [0, 1, 2, 3].map((i) => Array.from({ length: b }, (_, j) => (m >> (i * b + j)) & 1)), c = pairs(N).map(([x, y]) => dot(x, y)), r = N.map((x) => dot(x, x)); if (c[0] && c.every((x) => x === c[0]) && r.every((x) => x === r[0]) && r[0] > c[0]) n++; } return n; }; assert.equal(table(3), 0); assert.ok(table(4) > 0);
  // The plane of order 3.
  const P = Array.from({ length: 13 }, (_, i) => i); assert.equal(PLANE.length, 13); assert.ok(fair(PLANE, P)); assert.ok(pairs(PLANE).every(([a, b]) => a.filter((x) => b.includes(x)).length === 1)); assert.ok(PLANE.every((l) => l.length === 4)); assert.deepEqual(line(0, 4), [0, 4, 8, 10]); assert.deepEqual(line(3, 1), [3, 1, 8, 11]);
  // Squares.
  for (let a = 1; a < 5; a++) for (let b = 1; b < 5; b++) { assert.ok(latin(square(5, a))); assert.equal(different(square(5, a), square(5, b)), a === b ? 5 : 25); } for (let a = 1; a < 6; a++) for (let b = 1; b < 6; b++) if (latin(square(4, a)) && latin(square(4, b))) { assert.ok(a % 2 && b % 2); assert.equal(different(square(4, a), square(4, b)), Math.abs(a - b) === 2 ? 8 : 4); } assert.deepEqual([1, 2, 3, 4, 5].filter((a) => latin(square(6, a))), [1, 5]);
  // Codewords by their number of points.
  const w = Array(8).fill(0); for (let m = 0; m < 128; m++) { const S = seven.filter((i) => (m >> (i - 1)) & 1); if (!nim(S)) w[S.length]++; } assert.deepEqual(w, [1, 0, 0, 7, 7, 0, 0, 1]); assert.equal(nim([1, 2, 3, 7]), 7);
  // Four days for nine people; after two days the groups of the third have one person in each row and column.
  assert.ok(fair(DAYS.flat(), [0, 1, 2, 3, 4, 5, 6, 7, 8])); assert.ok(DAYS.every((d) => new Set(d.flat()).size === 9));
});

test('Expanders: expansion, partners, sweep cuts, steps of Margulis, zigzag, walks among bad vertices, Ramanujan graphs', () => {
  const { TWELVE, FOUR, sweep, PRIMES, partner, spec, prism, inner, ramanujan, steps, zigzag, stay } = EXPANDER, all = Array.from({ length: 4096 }, (_, m) => Array.from({ length: 12 }, (__, i) => i).filter((i) => (m >> i) & 1)), leave = (E, S) => E.filter(([i, j]) => S.includes(i) !== S.includes(j)).length;
  for (const E of [TWELVE.one, TWELVE.two, FOUR]) { assert.equal(new Set(E.map(String)).size, 18); for (let i = 0; i < 12; i++) assert.equal(E.filter((e) => e.includes(i)).length, 3); }
  // The expansion of the two graphs, and Cheeger's bounds.
  const half = all.filter((S) => S.length && S.length < 7); assert.equal(half.length, 2509); const h = (E) => Math.min(...half.map((S) => leave(E, S) / S.length)); assert.ok(Math.abs(h(TWELVE.one) - 1 / 3) < 1e-12); assert.equal(h(TWELVE.two), 1); assert.ok(half.some((S) => S.length === 6 && leave(TWELVE.two, S) === 18));
  for (const [E, first, best] of [[TWELVE.one, 0.438, 1 / 3], [TWELVE.two, 1.268, 1]]) { const { l, order } = sweep(E); assert.ok(Math.abs(l - first) < 1e-3); assert.ok(h(E) >= l / 2 && h(E) <= Math.sqrt(6 * l)); const cuts = Array.from({ length: 11 }, (_, i) => leave(E, order.slice(0, i + 1)) / Math.min(i + 1, 11 - i)); assert.ok(Math.abs(Math.min(...cuts) - best) < 1e-9); if (best < 1) assert.equal(cuts.filter((r) => r < best + 1e-9).length, 1); for (const S of half) assert.ok(leave(E, S) >= (l * S.length * (12 - S.length)) / 12 - 1e-9); }
  // Partners on the circle.
  for (const p of PRIMES) { for (let x = 1; x < p; x++) { assert.equal((x * partner('inverse', x, p)) % p, 1); assert.equal((x + partner('minus', x, p)) % p, 0); } assert.ok(Math.abs(3 - spec('minus', p)[1] - (2 - 2 * Math.cos((2 * Math.PI) / p))) < 1e-9); assert.ok(3 - spec('inverse', p)[1] > 0.177); }
  // Steps of Margulis and steps to the neighbours.
  const upTo = (rule) => { const d = steps(rule, 13); return Array.from({ length: 13 }, (_, t) => d.filter((x) => x <= t).length); }; assert.deepEqual(upTo('shear').slice(0, 8), [1, 5, 24, 92, 162, 168, 169, 169]); assert.equal(upTo('near').indexOf(169), 12); for (let t = 0; t < 7; t++) assert.equal(upTo('near')[t], 2 * t * t + 2 * t + 1);
  // The zigzag product: each large step can be taken back, four different neighbours, everything is reached.
  let seen = new Set(['0,1']); for (let t = 0; t < 5; t++) for (const s of [...seen]) { const z = s.split(',').map(Number), out = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => zigzag(z, a, b)); assert.equal(new Set(out.map((w) => String(w[3]))).size, 4); for (const w of out) { seen.add(String(w[3])); assert.ok([[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => String(zigzag(w[3], a, b)[3]) === s)); } } assert.equal(seen.size, 20);
  // Walks among bad vertices; omega is 2/3.
  for (const B of all.filter((S) => S.length === 4)) { assert.ok(stay(B, 3) < 1 / 6 + 1e-9); } for (const B of all.filter((_, i) => i % 7 === 0)) for (const t of [1, 2, 5, 9]) assert.ok(stay(B, t) <= (B.length / 12) * (B.length / 12 + 2 / 3) ** (t - 1) + 1e-12); for (let t = 1; t < 13; t++) assert.ok(Math.abs(stay([0, 1, 2], t) - (1 / 4) * (2 / 3) ** (t - 1)) < 1e-12);
  // Ramanujan graphs.
  assert.deepEqual(Array.from({ length: 30 }, (_, i) => i + 3).filter((m) => m > 12 && ramanujan(prism(m))), [14]); assert.deepEqual(PRIMES.filter((p) => p > 40 && ramanujan(spec('inverse', p))), [41, 47, 53]); assert.equal(inner(prism(6)).length, 10);
});

test('p-adic numbers: distances, nested balls, square roots, Newton polygons, the equation a·x² + b·y² = z²', () => {
  assert.deepEqual([power(48, 2), power(-18, 3), power(0, 5)], [4, 2, Infinity]); assert.deepEqual([size(2, 3), size(0, 3), size(-1, 5), size(Infinity, 2)], ['1/9', '1', '5', '0']);
  // Every number is found again from its place, and the ball of radius 3^−k round n holds exactly the numbers n mod 3^k.
  for (let n = 0; n < 27; n++) { assert.equal(nearestNumber(place(n)), n); for (const k of [0, 1, 2, 3]) { const [c, r] = ball(n, k); for (let m = 0; m < 27; m++) assert.equal(Math.hypot(place(m)[0] - c[0], place(m)[1] - c[1]) < r, (m - n) % 3 ** k === 0, `${n} ${k} ${m}`); } }
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => order(n, 2)), [0, 3, 6, 1, 4, 7, 2, 5, 8]);
  // A square that 3 does not divide has two roots at each step; 3 has a root mod 3 only; 9 has six roots mod 27.
  for (let c = 0; c < 27; c++) if (c % 3) for (const k of [1, 2, 3]) assert.equal(squares(c, k).length, c % 3 === 1 ? 2 : 0);
  assert.deepEqual([squares(3, 1), squares(3, 2), squares(9, 3)], [[0], [], [3, 6, 12, 15, 21, 24]]); assert.deepEqual(squares(7, 3), [13, 14]);
  const falls = (/** @type {number[]} */ v) => sides(v).map((q) => [q.n, q.fall / q.n]);
  assert.deepEqual(falls([1, 4, 1, 1, 0]), [[4, 1 / 4]]); assert.deepEqual(falls([4, 2, 0, 0, 0]), [[2, 2], [2, 0]]); assert.deepEqual(falls([0, 3, 1, 2, 4]), [[2, -0.5], [1, -1], [1, -2]]);
  // The number of fields without a solution is even, and there is a small rational solution exactly if it is 0.
  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { if (!a || !b) continue; const bad = [0, 2, 3, 5].filter((p) => !solvable(a, b, p)).length, w = witness(a, b); assert.equal(bad % 2, 0); assert.equal(!!w, bad === 0); if (w) assert.equal(a * w[0] ** 2 + b * w[1] ** 2, w[2] ** 2); }
});

test('stochastic calculus: stakes, steps, sums, a change of measure, mean rewards, prices', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), h = 1e-3, sum = (/** @type {number[]} */ a) => a.reduce((s, x) => s + x, 0);
  // Every choice of stakes has the mean gain 0; doubling wins on seven paths, and staking the position gives (S² − 3) / 2.
  for (let i = 0; i < 7; i++) near(sum(gains(Array.from({ length: 7 }, (_, j) => (i === j ? 1 : 0)))), 0);
  assert.deepEqual(gains([1, 0, 2, 0, 0, 0, 4]), [1, 1, 1, 1, 1, 1, 1, -7]); assert.deepEqual(gains([0, 1, -1, 2, 0, 0, -2]), [3, -1, -1, -1, -1, -1, -1, 3]);
  near(normal(1.96), 0.9750021049, 1e-9); near(normal(-4), 3.167e-5, 1e-8); near(normal(0.5) + normal(-0.5), 1);
  near(stepSums(wavy(1024))[0], 4, 1e-6); assert.ok(stepSums(wavy(256))[1] < 0.1 && stepSums(wavy(64))[1] > 0.1);
  // On the drawn paths the squares add up to about 1, and the three sums differ by them.
  for (const s of SEEDS) { const B = brownian(s, 1024); assert.ok(Math.abs(stepSums(B)[1] - 1) < 0.1); for (const n of [4, 16, 1024]) { const b = thin(B, n), [l, m, r] = [0, 0.5, 1].map((w) => running(b, w)[n]); near(m, B[1024] ** 2 / 2); near(r - l, stepSums(b)[1]); near((l + r) / 2, m); } }
  let many = 0, squares = 0; for (let s = 1; s <= 400; s++) { const x = brownian(s, 64)[64]; many += x / 400; squares += (x * x) / 400; } assert.ok(Math.abs(many) < 0.15 && Math.abs(squares - 1) < 0.2);
  for (const k in BENT) { const { f, slope, bend } = BENT[k]; for (const x of [-1.25, 0, 0.75]) { near((f(x + h) - f(x - h)) / (2 * h), slope(x), 1e-5); near((2 * lift(f, x, h)) / h ** 2, bend(x), 1e-5); } } near(lift(BENT.sq.f, 0.7, 0.5), 0.125);
  // The variance solves v' = −2av + s², and the mean rewards solve u_s = u_xx / 2 and start as the reward.
  for (const a of [0, 0.5, 2]) near((spread(a, 1.5, 1 + h) ** 2 - spread(a, 1.5, 1 - h) ** 2) / (2 * h), 2.25 - 2 * a * spread(a, 1.5, 1) ** 2, 1e-5);
  for (const k in REWARDS) { const { g, u } = REWARDS[k]; for (const x of [-1.25, -0.5, 0.25, 1.5]) { near(u(x, 0), g(x)); near(u(x, 1e-6), g(x), 1e-3); near((u(x, 1 + h) - u(x, 1 - h)) / (2 * h), (u(x + h, 1) - 2 * u(x, 1) + u(x - h, 1)) / (2 * h * h), 1e-5); let m = 0; for (let z = -8; z < 8; z += 0.001) m += 0.001 * bell(z) * g(x + z); near(u(x, 1), m, 2e-3); } }
  for (const S of [60, 100, 135]) for (const v of [0.1, 0.4, 1]) { let m = 0; for (let z = -8; z < 8; z += 0.001) m += 0.001 * bell(z) * Math.max(0, S * Math.exp(v * z - (v * v) / 2) - 100); near(call(S, v).price, m, 1e-2); near((call(S + h, v).price - call(S - h, v).price) / (2 * h), call(S, v).shares, 1e-5); assert.ok(call(S, v).price > S - 100); }
});

test('Riemann surfaces: charts, continuation, covers, gluings, hyperbolic polygons, divisors', () => {
  const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), h = 1e-6;
  // The arms are the directions of the derivative, by differences.
  for (const { f, arms } of Object.values(CHANGES)) for (const z of [[1, 0.5], [-0.5, 1], [0, -1.5]]) arms(z).forEach((d, i) => { const a = f(z), b = f(i ? [z[0], z[1] + h] : [z[0] + h, z[1]]); near((b[0] - a[0]) / h, d[0], 1e-4); near((b[1] - a[1]) / h, d[1], 1e-4); });
  near(angle(...CHANGES.inv.arms([1, 0.5])), 90); near(angle(...CHANGES.conj.arms([1, 0.5])), -90);
  nearest([1, 1], [1, -1]).forEach((x, i) => near(x, [1, 0][i])); nearest([0, 1], [1, 0]).forEach((x) => near(x, 0.5));
  // Around a circle of radius r about c, w comes back with the sign (−1)^(roots inside).
  for (const [roots, c, r, sign] of [[[0], 0, 1, -1], [[1, -1], 0, 2, 1], [[1, -1], 1, 1, -1], [[1, 0, -1], 0, 2, -1], [[1, 0, -1], 0.5, 1, 1]]) { const at = (k) => [c + r * Math.cos((k * Math.PI) / 40), r * Math.sin((k * Math.PI) / 40)], w0 = sheet(at(0), roots); let w = w0; for (let k = 0; k < 80; k++) w = follow(w, at(k), at(k + 1), roots); near(w[0], sign * w0[0]); near(w[1], sign * w0[1]); }
  assert.equal(hurwitz(2, Array(6).fill([2])), 2); assert.equal(hurwitz(3, [[3], [3], [3]]), 0); assert.equal(hurwitz(4, [[2, 2], [2, 2], [3, 1]]), -2);
  const kind = (/** @type {string} */ w, /** @type {string} */ b) => { const g = glued(w, [...b].map((x) => x === '1')); return [g.V, g.chi, g.oriented]; };
  assert.deepEqual(kind('abab', '0011'), [1, 0, true]); assert.deepEqual(kind('abab', '0000'), [2, 1, false]); assert.deepEqual(kind('abab', '0010'), [1, 0, false]); assert.deepEqual(kind('ababcdcd', '00110011'), [1, -2, true]); assert.deepEqual(kind('abcabc', '000111'), [2, 0, true]);
  // The angle against the angle between two circles perpendicular to the unit circle.
  for (const [n, r] of [[4, 0.5], [8, 0.84], [12, 0.93]]) { const t = Math.PI / n, d = (1 + r * r) / (2 * r * Math.cos(t)), p = [r, 0], c = [d * Math.cos(t), d * Math.sin(t)], u = [p[0] - c[0], p[1] - c[1]], cos = (u[0] ** 2 - u[1] ** 2) / (u[0] ** 2 + u[1] ** 2); near((Math.acos(-cos) * 180) / Math.PI, corner(n, r), 1e-6); }
  near(corner(8, 2 ** -0.25) * 8, 360);
  assert.ok(exists([[2, 5], [5, 0]], [[1, 2], [6, 3]]) && !exists([[2, 5]], [[1, 5]]) && !exists([[2, 5]], []));
  assert.deepEqual(missing([true, false, true, true, false]), [2, 2]); assert.equal(missing([true, false, false, true, true, false]), null);
});

test('Lie groups: products, rotations, exponentials, commutators, conjugation, reflections', () => {
  const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), times = (a, b) => a.map((r) => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0))), same = (a, b, e = 1e-9) => a.forEach((r, i) => r.forEach((x, j) => near(x, b[i][j], e)));
  const exp = (X) => { let S = X.map((r, i) => r.map((_, j) => +(i === j))), T = S; for (let k = 1; k < 60; k++) { T = times(T, X).map((r) => r.map((x) => x / k)); S = S.map((r, i) => r.map((x, j) => x + T[i][j])); } return S; };
  assert.deepEqual(after([1, 2], [-0.5, 0.5]), [0, 1]); assert.deepEqual(after([1, 2], [1, 3]), [3, 6]);
  for (const v of [[0, 0, 0], [1, 2, -0.5], [Math.PI, 0, 0], [0, -4, 1]]) { const [x, y, z] = v; same(rotation(v), exp([[0, -z, y], [z, 0, -x], [-y, x, 0]]), 1e-7); }
  assert.ok(equal(rotation([Math.PI / 2, 0, 0]), rotation([-1.5 * Math.PI, 0, 0])) && !equal(rotation([1, 0, 0]), rotation([0, 1, 0])));
  for (const [b, c] of [[2, 2], [-3, 3], [0, 4], [1, -4], [4, 4]]) { const E = exp([[0, b], [c, 0]]); near(E[0][0] + E[1][1], traceExp(b * c), 1e-7); assert.ok(traceExp(b * c) >= -2); }
  // The four moves of the car, as matrices, and their leading term.
  const go = (s) => [[1, 0, s], [0, 1, 0], [0, 0, 1]], turn = (t) => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];
  for (const [s, t] of [[1, 0.5], [2, 1.5]]) { const M = [go(s), turn(t), go(-s), turn(-t)].reduce(times), p = parked(s, t); same(M, [[1, 0, p[0]], [0, 1, p[1]], [0, 0, 1]]); near(Math.hypot(...p), 2 * s * Math.sin(t / 2)); }
  for (const q of [0.5, 2]) { const [u, v] = [1.5, 0.5], [a, b] = conjugated([u, v], q), r = Math.sqrt(q); same(times(times([[r, 0], [0, 1 / r]], [[0, u + v], [u - v, 0]]), [[1 / r, 0], [0, r]]), [[0, a + b], [a - b, 0]]); near(a * a - b * b, u * u - v * v); }
  assert.deepEqual(kinds([0, -1, 1, 0]), { skew: true, traceless: true }); assert.deepEqual(kinds([1, 0, 0, -1]), { skew: false, traceless: true });
  const count = (d, r) => closure([1, 0], [Math.sqrt(r) * Math.cos((d * Math.PI) / 180), Math.sqrt(r) * Math.sin((d * Math.PI) / 180)]).length;
  assert.deepEqual([[90, 1], [120, 1], [135, 2], [150, 3], [144, 1], [120, 2], [144, 2]].map(([d, r]) => count(d, r)), [4, 6, 8, 12, 10, 12, 20]);
});

test('commutative algebra: quotients, fractions, monomial ideals, digits, curves, components, valuations', () => {
  assert.deepEqual(primeFactors(60), [2, 3, 5]); assert.equal(factors(72), 5);
  // F₃[x]/(x² + ux + v): the kind, against a search through all products.
  for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) { const zero = (f, g) => times(f, g, u, v).every((x) => !x); const kind = NONZERO.some((f) => zero(f, f)) ? 'nilpotent' : NONZERO.some((f) => NONZERO.some((g) => zero(f, g))) ? 'product' : 'field'; assert.equal(quotient(u, v), kind, `${u} ${v}`); }
  for (let a = 1; a <= 30; a++) for (let b = 1; b <= 30; b++) { const [r, s] = bezout(a, b); const g = r * a + s * b; assert.ok(g > 0 && a % g === 0 && b % g === 0, `${a} ${b}`); }
  // a/1 = 0 in the localization of Z/12 at s exactly if a power of s kills a.
  for (let s = 1; s < 12; s++) for (let a = 0; a < 12; a++) { let v = a; for (let k = 0; k < 4; k++) v = (v * s) % 12; assert.equal(a % away(12, s) === 0, v === 0, `${a} at ${s}`); }
  assert.equal(colength([[3, 0], [1, 1], [0, 2]]), 4); assert.equal(colength([[1, 1]]), Infinity); assert.deepEqual(minimal([[2, 1], [1, 1], [0, 3], [1, 1]]), [[1, 1], [0, 3]]);
  assert.equal(depth5(57, -1), 3); assert.equal(depth5(68, -1), 3); for (let x = 0; x < 625; x++) assert.equal(depth5(x, 2), 0);
  assert.deepEqual([fibreDim('square', 0), fibreDim('extra', 0), fibreDim('extra', 1), fibreDim('inverse', 0), fibreDim('inverse', 2)], [2, 2, 1, 0, 1]);
  for (const c of Object.values(PLANE_CURVES)) for (let i = -8; i <= 8; i++) { const t = i / 4, [x, y] = c.at(t), [u, v] = c.dir(t), h = 1e-5, dx = (c.F(x + h, y) - c.F(x - h, y)) / (2 * h), dy = (c.F(x, y + h) - c.F(x, y - h)) / (2 * h); assert.ok(Math.abs(c.F(x, y)) < 1e-9 && Math.abs(dx * u + dy * v) < 1e-6); assert.equal(c.singular(t), Math.hypot(dx, dy) < 1e-6, `${c.name} at ${t}`); }
  for (let c = -2; c <= 2; c++) for (let u = -4; u <= 4; u++) for (const [x, y] of above(c, u).real) assert.ok(Math.abs(x * y - 1) < 1e-9 && Math.abs(x + c * y - u) < 1e-9);
  assert.equal(above(0, 0).count, 0); assert.equal(above(1, 2).count, 1); assert.equal(above(-1, 0).count, 2);
  // Every point with coordinates 0 or 1 solves the equations exactly if it lies on a component; and Krull's bound.
  for (let k = 0; k < 64; k++) { const eqs = EQUATIONS.filter((_, i) => k & (1 << i)), C = components(eqs); assert.ok(C.every((s) => s.length <= eqs.length)); for (let p = 0; p < 8; p++) { const at = { x: p & 1, y: (p >> 1) & 1, z: p >> 2 }; assert.equal(eqs.every((e) => [...e].some((v) => !at[v])), C.some((s) => s.every((v) => !at[v]))); } }
  for (const p of [2, 3]) for (let a = 1; a <= 16; a++) for (let b = 1; b <= 16; b++) { const [x, y, z] = [a, b, a + b].map((n) => val(n, p)); assert.ok(x === y ? z >= x : z === Math.min(x, y)); }
});

test('schemes: primes, values of fractions, zeros, intersections, chains, fibres', () => {
  assert.deepEqual(primesOf(-60), [2, 3, 5]); assert.deepEqual(primesOf(1), []);
  for (const p of [2, 3, 5, 7]) for (let a = -9; a <= 9; a++) for (let b = 1; b <= 12; b++) { const v = valueAt(a, b, p); if (v !== null) assert.equal(Math.abs((v * b - a) % p), 0, `${a}/${b} at ${p}`); if (b % p) assert.notEqual(v, null); }
  assert.equal(valueAt(6, 2, 2), 1); assert.equal(valueAt(3, 6, 3), 2); assert.equal(valueAt(1, 6, 3), null);
  for (let x = -4; x <= 4; x++) assert.deepEqual(cubic([x, 0]), [x ** 3 + x * x + 3 * x - 5, 0]);
  for (const z of [[-1, 2], [-1, -2]]) assert.ok(Math.hypot(...cubic(z)) < 1e-12);
  for (let m = -2; m <= 2; m++) for (let c = -4; c <= 4; c++) { const { kind, x } = meet(m, c); assert.equal(x.length, { two: 2, double: 1, complex: 0 }[kind]); for (const t of x) assert.ok(Math.abs(t * t - m * t - c) < 1e-9); }
  // A prime (f) lies in (x − a, y − b) if f(a, b) = 0, and the lengths of all chains are at most 2.
  assert.deepEqual(TILES[1].in, [4]); assert.deepEqual(TILES[2].in, [4, 5]);
  const all = Array.from({ length: 64 }, (_, k) => [0, 1, 2, 3, 4, 5].filter((i) => k & (1 << i))).filter((s) => s.length).map((s) => chainOf(s)).filter((n) => typeof n === 'number'); assert.equal(Math.max(...all), 2);
  // The fibre against the ring itself: idempotents and nilpotents of F_p[x]/(x² − d).
  for (const p of [2, 3, 5, 7, 11]) for (let d = -12; d <= 12; d++) {
    const m = (n) => ((n % p) + p) % p; let nil = 0, idem = 0;
    for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { const s = [m(a * a + d * b * b), m(2 * a * b)]; if ((a || b) && !s[0] && !s[1]) nil++; if (s[0] === a && s[1] === b) idem++; }
    assert.equal(fibre(d, p), nil ? 'double' : idem === 4 ? 'two' : 'one', `${d} ${p}`);
  }
  assert.deepEqual([4, 2, 0, -4].map((d) => fibre(d, 0)), ['two', 'one', 'double', 'one']);
});

test('sheaf cohomology: covers of the circle, exact dimensions, monomials on the plane, sections on a curve', () => {
  for (let k = 1; k <= 4; k++) for (let L = 60; L <= 360; L += 30) {
    const c = cech(k, L); assert.equal(c.covers, L === 360 || k * L > 360, `${k} ${L}`); if (!c.covers) continue;
    assert.ok(c.square, 'd after d is 0'); assert.deepEqual(c.h, [1, L === 360 ? 0 : 1], `${k} ${L}`);
  }
  assert.deepEqual(cech(2, 210).dim, [2, 2, 0]); assert.deepEqual(cech(3, 150).dim, [3, 3, 0]); assert.deepEqual(cech(3, 270).pairs, [2, 2, 2]);
  assert.equal(jumps([1, -2, 0], 3).reduce((a, b) => a + b), -3);
  // The powers of x that are sections over both charts, and over none.
  for (let d = -8; d <= 8; d++) { const all = Array.from({ length: 41 }, (_, i) => i - 20); assert.deepEqual(onLine(d), [all.filter((k) => k >= 0 && k <= d).length, all.filter((k) => k < 0 && k > d).length]); }
  // Exactness: each space is the sum of the ranks of the maps to it and from it.
  for (let d = -5; d <= 6; d++) for (let k = 1; k <= 4; k++) { const { dims, ranks } = sequence(d, k); dims.forEach((n, i) => assert.equal(n, (ranks[i - 1] ?? 0) + (ranks[i] ?? 0), `${d} ${k} ${i}`)); assert.ok(ranks.every((r) => r >= 0)); }
  for (let d = -8; d <= 4; d++) { let n0 = 0, n2 = 0; for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) { const g = degree([a, b, d - a - b]); n0 += g === 0; n2 += g === 2; } assert.equal(n2, topDegree(d)); assert.equal(n0, topDegree(-d - 3)); }
  // Duality and Riemann-Roch: the bounds for L and for its dual twisted by ω match.
  for (let g = 0; g <= 4; g++) for (let d = -5; d <= 12; d++) assert.deepEqual(sections(g, d).map((h) => h - (d + 1 - g)), sections(g, 2 * g - 2 - d), `${g} ${d}`);
});

test('representations: tables, multiplicities, orbits, hook lengths and branching, tensor powers', () => {
  for (const t of ['s4', 'd4']) { const rows = [...TABLES[t].rows, TABLES[t].last]; rows.forEach((r, i) => rows.forEach((s, j) => assert.equal(inner(t, r, s), i === j ? 1 : 0))); assert.equal(TABLES[t].sizes.reduce((a, b) => a + b), TABLES[t].order); }
  assert.deepEqual(partsS3([3, 1, 0]), [1, 0, 1]); assert.deepEqual(partsS3([4, 0, 1]), [1, 1, 1]);
  // The span of the six rearrangements against the rank of their matrix.
  const rank = (m) => { m = m.map((r) => [...r]); let k = 0; for (let c = 0; c < 3; c++) { const i = m.findIndex((r, j) => j >= k && Math.abs(r[c]) > 1e-9); if (i < 0) continue; [m[k], m[i]] = [m[i], m[k]]; for (let j = k + 1; j < m.length; j++) { const f = m[j][c] / m[k][c]; m[j] = m[j].map((x, q) => x - f * m[k][q]); } k++; } return k; };
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) assert.equal(spanOfLetters([a, b, c]), rank([[a, b, c], [b, a, c], [b, c, a], [c, b, a], [c, a, b], [a, c, b]]));
  const f = [2, 1, 0, 1]; for (let j = 0; j < 4; j++) { const s = [0, 1, 2, 3].reduce((t, k) => { const [x, y] = fourier(f, k), a = (Math.PI / 2) * j * k; return t + x * Math.cos(a) - y * Math.sin(a); }, 0); assert.ok(Math.abs(s - f[j]) < 1e-9); }
  let orbits = 0; for (let i = 0; i < 16; i++) { const { orbit: o, fix } = orbitOfColours([0, 1, 2, 3].map((b) => (i >> b) & 1)); assert.equal(o.length * fix.length, 8); orbits += 1 / o.length; } assert.ok(Math.abs(orbits - 6) < 1e-9);
  // Reciprocity: the irreducible parts of an induced representation have its dimension, and restricting 1, ε, V gives 1, 1, 2.
  for (const { index, w } of Object.values(INDUCED)) { for (const { m } of w) assert.equal(m[0] + m[1] + 2 * m[2], index); assert.deepEqual([0, 1, 2].map((j) => w.reduce((s, x) => s + x.m[j], 0)), [1, 1, 2]); }
  const parts = (n, top = n) => (n ? Array.from({ length: Math.min(n, top) }, (_, i) => i + 1).flatMap((k) => parts(n - k, k).map((p) => [k, ...p])) : [[]]);
  for (let n = 2, order = 2; n <= 6; order *= ++n) { assert.equal(parts(n).reduce((s, p) => s + dimension(p) ** 2, 0), order); for (const p of parts(n)) assert.equal(smaller(p).reduce((s, q) => s + dimension(q), 0), dimension(p)); }
  assert.equal(dimension([3, 2, 1]), 16); assert.deepEqual(clebsch(3, 2), [5, 3, 1]);
  for (let k = 0; k <= 6; k++) for (let n = 0; n <= 6; n++) { let s = 0; for (let i = 0; i < 400; i++) s += (integrand(k, n, (Math.PI * (i + 0.5)) / 400) * Math.PI) / 400; assert.ok(Math.abs(s - inPower(k, n)) < 1e-6, `${k} ${n}`); }
});

test('elliptic curves: the group law, orders, counts modulo 7 and the bound of Hasse, the torus, exact multiples', () => {
  const near = (a, b) => assert.ok(a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6 * (1 + Math.hypot(...b)) : a === b, `${a} is not ${b}`), on = ({ a, b }, x, s) => [x, s * Math.sqrt(x ** 3 + a * x + b)];
  near(plus(TWO, [-1, 2], [0, 1]), [2, 1]); assert.equal(plus(TWO, [-1, 2], [-1, -2]), null);
  const P = [-1.4, -0.6, 0.1, 2.2, 3].flatMap((x) => [on(TWO, x, 1), on(TWO, x, -1)]); for (const p of P) for (const q of P) for (const r of P) { const l = plus(TWO, plus(TWO, p, q), r), m = plus(TWO, p, plus(TWO, q, r)); if (l && m && Math.hypot(...l) < 1e4) near(l, m); }
  assert.deepEqual(multiples({ a: 0, b: 1 }, [2, 3], 6), [[2, 3], [0, 1], [-1, 0], [0, -1], [2, -3], null]);
  assert.equal(disc({ a: -3, b: 2 }), 0); near(cubicRoots({ a: -3, b: 2 }), [-2, 1]); assert.equal(cubicRoots(TWO).length, 3);
  for (const p of [5, 7, 11, 13]) for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) if (disc({ a, b }) % p) { const n = points({ a, b }, p).length + 1; assert.ok(Math.abs(p + 1 - n) <= 2 * Math.sqrt(p)); if (p === 7 && n === 13) assert.equal(a, 0); }
  assert.equal(points({ a: 0, b: 3 }, 7).length + 1, 13);
  for (const z of [[1 / 8, 0], [5 / 24, 0.5], [7 / 12, 0], [0.75, 0.5]]) { const [x, y] = onCurve(z); assert.ok(Math.abs(y * y - x ** 3 + x) < 1e-9); for (const w of [[1 / 6, 0], [11 / 24, 0.5]]) near(plus(LEMNISCATE, [x, y], onCurve(w)), onCurve([z[0] + w[0], z[1] + w[1]])); }
  assert.deepEqual(tower(3).slice(0, 2), [[3n, 1n], [129n, 100n]]); assert.ok(tower(12).slice(1).every(([, d]) => d !== 1n));
});

test('modular forms: weights from q-series, cancelling directions, weight 12, the coefficients of Δ, the tail of the integral', () => {
  const pol = (a) => [Math.cos(a), Math.sin(a)], pw = (z, k) => { let p = [1, 0]; for (let i = 0; i < k; i++) p = [p[0] * z[0] - p[1] * z[1], p[0] * z[1] + p[1] * z[0]]; return p; }, near = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6, `${a} is not ${b}`);
  for (const [f, k] of [['e4', 4], ['e6', 6], ['delta', 12]]) for (const d of [63, 75, 88, 111]) { const z = pol((d * Math.PI) / 180); near(ratio(f, z), pw(z, k)); }
  assert.equal(ratio('e6', [0, 1]), null);
  // No single power fits E4 + E6 at two angles.
  for (let k = 0; k <= 14; k++) assert.ok([63, 75].some((d) => { const z = pol((d * Math.PI) / 180), r = ratio('sum', z), p = pw(z, k); return Math.hypot(r[0] - p[0], r[1] - p[1]) > 1e-3; }));
  for (const [n, zero] of [[4, [6]], [6, [4, 8]]]) for (const k of [3, 4, 5, 6, 7, 8, 9]) { const s = turned([2, 1], n, k).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]); assert.equal(Math.hypot(...s) < 1e-9, k % 2 === 1 || zero.includes(k), `${n} ${k}`); }
  assert.equal(orbit([1, 0], 4).length, 4); assert.equal(area([1, 1], [0, 1]), 1);
  const c = tau(16).map(Number); assert.deepEqual(c.slice(0, 6), [1, -24, 252, -1472, 4830, -6048]); assert.equal(c[1] * c[3], c[7] + 2 ** 11 * c[1]);
  for (let i = 0; i < 4; i++) assert.equal(CUBE[i] - SQUARE[i], 1728 * [0, 1, -24, 252][i]);
  assert.ok(below('delta', 6) / below('delta', 2) < 1.01); assert.ok(below('e4', 6) / below('e4', 2) > 10); assert.ok(height('delta', 2.5) < 1e-3 * height('delta', 1));
});

test('algebraic number theory: ideals by counting, products of ideals, primes, Minkowski on quarter steps', () => {
  // The index of an ideal is one over the share of the numbers in it, counted on a period of 60.
  for (const gens of [[[2, 0], [4, 0]], [[2, 0], [1, 1]], [[3, 0], [2, 0]], [[3, 1], [0, 2]], [[-4, 1], [5, -1]], [[0, 0], [1, 1]]]) {
    const I = ideal(gens), P = index(I); let n = 0;
    for (let a = 0; a < 2 * P; a++) for (let b = 0; b < 2 * P; b++) if (has(I, [a, b])) n++;
    assert.equal(n, 4 * P); for (const g of gens) assert.ok(has(I, g));
  }
  assert.equal(index(ideal([[0, 0], [0, 0]])), 0);
  const of = (k) => ideal(IDEALS[k].gens), main = (I) => norm(smallest(I), -5) === index(I);
  for (const i of Object.keys(IDEALS)) for (const j of Object.keys(IDEALS)) { const L = product(of(i), of(j)); assert.equal(index(L), index(of(i)) * index(of(j))); assert.equal(main(L), (i === 'one') === (j === 'one')); }
  assert.deepEqual(PRIMES.map((p) => [kind(-1, p), kind(-5, p)].join()), ['ramifies,ramifies', 'is inert,splits', 'splits,ramifies', 'is inert,splits', 'is inert,is inert', 'splits,is inert']);
  assert.deepEqual(roots(-5, 7), [3, 4]);
  // Every parallelogram of the figure with an area above 4 holds a lattice point.
  const steps = Array.from({ length: 13 }, (_, i) => (i - 6) / 4);
  for (const a of steps) for (const b of steps) for (const c of steps) for (const d of steps) if (4 * Math.abs(a * d - b * c) > 4) assert.ok(inside([a, b], [c, d]).length, `${a},${b} ${c},${d}`);
  assert.equal(inside([1, 0], [0, 1]).length, 0); assert.equal(name([0.5, -0.5], '√−3'), '(1 − √−3)/2'); assert.equal(name([0, 1], 'i'), 'i');
});

test('differential forms: integrals along steps, small squares, Stokes on squares, clocks, rings', () => {
  const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  // The closed formulas agree with sums over many small steps.
  const value = { xdy: ([x], d) => x * d[1], half: ([x], d) => (x * x * d[1]) / 2, exact: ([x, y], d) => y * d[0] + x * d[1] };
  for (const form of Object.keys(value)) {
    const a = [-1, 0.5], b = [2, -1], n = 4000, d = [3 / n, -1.5 / n]; let s = 0;
    for (let i = 0; i < n; i++) s += value[form]([a[0] + d[0] * (i + 0.5), a[1] + d[1] * (i + 0.5)], d);
    near(along(form, [a, b]), s, 1e-6);
  }
  near(along('xdy', [[-1, -1], [2, -1], [2, 2]]), 6); near(along('exact', [[-1, -1], [0, 2], [1, -2], [2, 2]]), 3);
  for (const h of [2, 1, 0.125]) { near(along('half', square([1, -1], h)) / h ** 2, 1 + h / 2); near(along('exact', square([1, -1], h)), 0); }
  // Stokes for every region of a 3 × 2 board, with holes and separate pieces.
  const board = [-2, -1, 0].flatMap((x) => [0, 1].map((y) => [x, y]));
  for (let bits = 0; bits < 64; bits++) { const cells = board.filter((_, i) => (bits >> i) & 1); for (const form of ['xdy', 'half']) near(rim(cells).reduce((s, [a, b]) => s + along(form, [a, b]), 0), cells.reduce((s, c) => s + INSIDE[form](c), 0)); }
  assert.equal(rim([[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]).length, 16);
  // The integral of the pulled-back form does not depend on the clock.
  for (const c of [[0, 0.5, 1], [0, 1.25, 1], [0, -0.25, 1], [1, 0.25, 0]]) { let s = 0; const n = 2000; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n; s += pulled(c, x, x < 0.5 ? 0 : 1) / n; } near(s, (clock(c, 1) ** 3 - clock(c, 0) ** 3) / 3, 1e-5); }
  assert.deepEqual(minors([0, 1, 0], [0, 0, 1]), [0, 0, 1]); assert.deepEqual(minors([1, 0, 0], [0, -2, 0]), [-2, 0, 0]);
  assert.equal(clashes([1, -1, 1, -1]), 4); assert.equal(clashes([1, -1, 1, 1]), 2);
  assert.deepEqual(fits('hill', [0, 2, 1, -1]), [true, true, true, true]); assert.deepEqual(fits('turn', [0, 1, 2, 3]), [true, true, true, false]);
});

Object.assign(PAGES, { 'code-planes': CODE.FIGURES, 'design-planes': DESIGN.FIGURES, 'expander-planes': EXPANDER.FIGURES, 'forcing-planes': FORCING.FIGURES, 'matroid-planes': MATROID.FIGURES, 'model-planes': MODEL.FIGURES, 'partition-planes': PARTITION.FIGURES, 'polytope-planes': POLYTOPE.FIGURES, 'ramsey-planes': RAMSEY.FIGURES, 'tableau-planes': TABLEAU.FIGURES });
for (const [page, figures] of Object.entries(PAGES)) {
  for (const [name, { draw, desc, height, last }] of Object.entries(figures)) {
    test(`${page} ${name}: the opening picture is whole, and lies inside its frame on a wide and a narrow board`, () => {
      const drawn = record(draw);
      assert.ok(desc.length > 20);
      for (const [w, h] of [[640, height], [WIDE, height], [330, narrowHeight(drawn, last)]]) {
        const { scene } = layout(drawn, w);
        assert.ok(scene.strokes.length && !/NaN|undefined|Infinity/.test(JSON.stringify(scene)), `w = ${w}: a number is missing`);
        assert.ok(!/var\(--(?:var|color-mix)/.test(JSON.stringify(scene)), `w = ${w}: a color is wrapped twice`);
        for (const { plot } of scene.charts) assert.ok(plot.x >= 0 && plot.x + plot.w <= w && plot.y + plot.h <= h, `w = ${w}: a plane leaves the frame`);
        for (const t of scene.captions) {
          const wide = 0.52 * t.size * t.text.replace(/[_^{}]/g, '').length, x = t.left ?? t.cx - wide / 2;
          assert.ok(x >= -4 && x + wide <= w + 6 && t.cy > 0 && t.cy < h, `w = ${w}: "${t.text}" leaves the frame (${Math.round(x)}–${Math.round(x + wide)}, ${t.cy} of ${h})`);
        }
      }
    });
  }
}

test('sheaves: gluing, the two axioms, germs, connected parts, units and fibres', () => {
  assert.deepEqual([agrees([0, 1, 0, 1.5]), agrees([1, 1, 0, 1.5])], [[true, true], [false, true]]);
  assert.deepEqual([axioms([[1, 0], [0, 1]]), axioms([[1, 2], [1, 1]])], [{ locality: true, gluing: false }, { locality: false, gluing: true }]);
  assert.deepEqual([equalOn('abs', 0.5, 0.5), equalOn('abs', 0.5, 1), equalOn('poly', 0.5, 0.25)], [true, false, false]);
  assert.deepEqual(runs([true, true, false, true]), [[0, 1], [3, 3]]); assert.deepEqual([zeroIn(0, 1), zeroIn(0.9, 0.25)], [false, true]); assert.deepEqual(fibres(1, [0, 0, 0, 1]), [1, 1, 1, 2]);
});

test('Dirichlet series: sums over divisors, multiplicative sequences, characters and Perron\'s integral', () => {
  assert.deepEqual(divisorSums([1, -1, -1, 0, -1, 1, -1, 0, 0, 1]), [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(divisorSums([1, -1, -1, 1, -1, 1, -1, -1, 1, 1]), [1, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  assert.deepEqual([1, 12, 8, 30].map(splitPowers), [[], [4, 3], [8], [2, 3, 5]]);
  assert.equal(multiplicative({ 3: 2, 4: -1 }, 12), -2); assert.ok(complete({ 2: -1, 3: 0, 4: 1, 8: -1, 9: 0 })); assert.ok(!complete({ 2: 2, 3: 1, 4: 1, 8: 1, 9: 1 }));
  assert.deepEqual([powers(2, 5), powers(3, 7)], [[2, 4, 3, 1], [3, 2, 6, 4, 5, 1]]);
  assert.deepEqual([combine([1, -1, -1, 1]), combine([1, 1, 0, 0])], [[0, 4, 0, 0], [2, 0, 2, 0]]); assert.equal(series([1, -1], 2), 0.75);
  assert.ok(Math.abs(perron(1, 10) - Math.atan(10) / Math.PI) < 1e-6); assert.ok(Math.abs(perron(2, 200) - 1) < 0.01); assert.ok(Math.abs(perron(0.5, 200)) < 0.01);
});

// A reader reaches many states that no goal asks for. Walk through them with the page's own controls, and read every line of text.
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
/** Stand-ins for the controls in a widget's HTML: rows of buttons, sliders, and any other element. */
function controlsOf(html = '') {
  const found = new Map(), acts = [], live = new Set(), absent = new Set(), plain = () => ({ textContent: '', innerHTML: '', addEventListener() {}, setAttribute() {}, querySelectorAll: () => [], classList: { toggle() {} } });
  for (const [, id, inner] of html.matchAll(/<div class="row"[^>]*? id="([^"]+)"[^>]*>(.*?)<\/div>/g)) {
    const buttons = [...inner.matchAll(/data-v="([^"]*)"/g)].map(([, v]) => { const b = { ...plain(), dataset: { v }, addEventListener: (_, f) => { live.add(b); acts.push(() => f({ currentTarget: b, target: b })); } }; return b; });
    found.set(id, { ...plain(), querySelectorAll: () => buttons });
  }
  for (const [tag, id] of html.matchAll(/<input id="([^"]+)"[^>]*>/g)) {
    const at = (name) => +tag.match(new RegExp(` ${name}="([^"]*)"`))[1], input = { ...plain(), value: String(at('value')), addEventListener: (_, f) => { acts.push((r) => { input.value = String(at('min') + Math.round(r() * (at('max') - at('min')))); f({ target: input }); }); } };
    found.set(id, input);
  }
  return { acts, dead: () => (html.match(/<button/g) ?? []).length - live.size, absent, control(id) { if (!html.includes(` id="${id}"`)) absent.add(id); if (!found.has(id)) found.set(id, plain()); return found.get(id); } };
}
const widgets = topicSlugs(ROOT).flatMap((slug) => JSON.parse(readFileSync(new URL(`../content/${slug}.json`, import.meta.url), 'utf8')).sections.flatMap((s) => s.blocks)).filter((b) => b.type === 'widget' && PAGES[b.slug]);

test('every module of plane figures is in PAGES, so that the tests of all figures reach it', () => {
  const folder = new URL('../js/figures/', import.meta.url), names = readdirSync(folder).flatMap((f) => [...readFileSync(new URL(f, folder), 'utf8').matchAll(/^mountPlanes\('([^']+)'/gm)].map((m) => m[1]));
  assert.ok(names.length > 100); assert.deepEqual(names.filter((n) => !PAGES[n]), []);
});

for (const { slug, params } of widgets) {
  test(`${params.widgetId}: every line of text fits a narrow board, whatever the reader does`, () => {
    const { acts, control, dead, absent } = controlsOf(params.controls), r = seeded(7); let targets = [], show = () => {};
    const { draw, last } = PAGES[slug][params.figure], drawn = record(draw, { changed() {}, control, goals: (o) => { targets = o.targets; show = () => o.onSelect?.(); return { update() {} }; } });
    assert.deepEqual([...absent], [], 'the figure asks for a control that the page does not have'); assert.equal(dead(), 0, 'a button does nothing: the id that the figure uses must stand on the row around it');
    const wide = new Set(), high = narrowHeight(drawn, last), low = new Set();
    for (let n = 0; n < 250; n++) {
      const moves = [...acts, ...targets.filter((t) => t.setup).map((t) => () => { t.setup(); show(); }), ...drawn.taps.map((t) => () => t.onTap()), ...[...drawn.handles.values()].flatMap((h) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map((d) => () => h.by(d)))];
      if (moves.length) moves[Math.floor(r() * moves.length)](r);
      for (const w of [330, 300, 270]) for (const t of layout(drawn, w).scene.captions) { const long = 0.52 * t.size * t.text.replace(/[_^{}]/g, '').length, x = t.left ?? t.cx - long / 2; if (x < -4 || x + long > w + 6) wide.add(t.text); if (w === 330 && t.cy + 6 > high) low.add(t.text); }
    }
    assert.deepEqual([...wide], []); assert.deepEqual([...low], [], 'text below the height that the page reserves: give the figure `last`');
  });
}

test('Moduli spaces: the cross-ratio, j, the six values of λ, gluings and curves with nodes', () => {
  // The cross-ratio does not change under x ↦ (px + q)/(rx + s), and it sends the first three points to 0, 1, ∞.
  const p = [-3, -1, 3, 1], f = (/** @type {number} */ x) => (2 * x + 1) / (x + 7); assert.equal(crossRatio(p), 4); assert.ok(Math.abs(crossRatio(p.map(f)) - 4) < 1e-9); assert.deepEqual([crossRatio([-3, -1, 3, -3]), crossRatio([-3, -1, 3, -1])], [0, 1]);
  // j does not change under (a, b) ↦ (u⁴a, u⁶b), it is 1728 for b = 0 and 0 for a = 0, and with three real roots it is at least 1728.
  for (let a = -4; a <= 4; a += 0.5) for (let b = -4; b <= 4; b += 0.5) { if (Math.abs(cubicDisc(a, b)) < 1e-9) continue; assert.ok(Math.abs(jOf(a, b) - jOf(1.5 ** 4 * a, 1.5 ** 6 * b)) < 1e-6 * (1 + Math.abs(jOf(a, b)))); if (cubicDisc(a, b) < 0) assert.ok(jOf(a, b) >= 1728 - 1e-9); }
  assert.deepEqual([jOf(2, 0), jOf(0, 3), jOf(-3, 1), jAt('move', 2), jAt('move', -1), jAt('six', 0), jAt('six', -3), jAt('two', 2.5)], [1728, 0, 2304, null, 2304, null, 0, 2304]);
  // The six values have the same j, and the number of different ones is 6, 3 or 2.
  for (const l of /** @type {[number, number][]} */ ([[1.5, 0.75], [2, 0], [-1, 0], [0.5, Math.sqrt(3) / 2], [0.25, -1.25]])) { const J = jLambda(l); for (const w of sixValues(l)) { const K = jLambda(w); assert.ok(Math.hypot(K[0] - J[0], K[1] - J[1]) < 1e-6 * (1 + Math.hypot(...J))); } }
  assert.deepEqual([[1.5, 0.75], [2, 0], [0.5, Math.sqrt(3) / 2]].map((l) => different(sixValues(/** @type {[number, number]} */ (l))).length), [6, 3, 2]); assert.ok(Math.abs(jLambda([2, 0])[0] - 1728) < 1e-9);
  assert.deepEqual(['three', 'two', 'none'].map((k) => Object.keys(CORNERS).filter((s) => keepsSides(k, s)).join('')), ['eabcrs', 'ea', 'e']); assert.deepEqual([rounds('e').length, rounds('a').length, rounds('c').length, rounds('r').length], [1, 2, 1, 3]);
  // In a stable curve with two parts and m nodes the parameters are 3g − 3 + n − m, and genus 2 without points and with two nodes is not stable.
  for (let i = 0; i < 243; i++) { const [a, b, c, d, e] = [0, 1, 2, 3, 4].map((j) => Math.floor(i / 3 ** j) % 3), x = joined([a, b], [c, d], e + 1); if (!x.stable) continue; assert.equal(x.parts[0] + x.parts[1], 3 * x.genus - 3 + x.marks - (e + 1)); assert.ok(x.parts.every((q) => q >= 0)); assert.ok(!(x.genus === 2 && x.marks === 0 && e === 1)); }
});

test('Intersection theory: cycles of f = t, common points, self-intersections and Euler characteristics', () => {
  // Every listed point solves f = t, also the ones that are not real, and the degree does not depend on t.
  const f = /** @type {Record<string, (z: [number, number]) => [number, number]>} */ ({ cubic: ([x, y]) => [x ** 3 - 3 * x * y * y - 3 * x, 3 * x * x * y - y ** 3 - 3 * y], sum: ([x, y]) => [x + x / (x * x + y * y), y - y / (x * x + y * y)], square: ([x, y]) => [x * x - y * y, 2 * x * y] });
  for (const [k, m] of Object.entries(RATIONAL)) for (let t = -2.5; t <= 2.5; t += 0.5) { const c = m.at(t); assert.equal(c.reduce((s, q) => s + q[2], 0), m.degree); for (const [x, y] of c) { const [a, b] = f[k]([x, y]); assert.ok(Math.hypot(a - t, b) < 1e-9); } }
  assert.deepEqual([RATIONAL.cubic.at(2).length, RATIONAL.cubic.at(1).length, RATIONAL.sum.at(-2).length], [2, 3, 1]); assert.deepEqual([commonDivisor(6, 4), commonDivisor(3, 0), commonDivisor(2, 3)], [2, 3, 1]);
  // The points in the plane and at infinity together give the number of the classes, if the curves meet properly.
  for (let i = 0; i < 625; i++) { const [a, b, c, d] = [0, 1, 2, 3].map((j) => (Math.floor(i / 5 ** j) % 5) - 2); if (a === c && b === d) continue; for (const k of ['parabola', 'line']) { const r = commonPoints(k, [a, b], [c, d]); assert.equal(r.proper, !(k === 'line' && b === 1 && d === 1)); if (r.proper) assert.equal(r.plane.reduce((s, q) => s + q[2], 0) + r.far, r.n); for (const [x, y] of r.plane) if (!y) assert.ok(Math.abs((x - a) * (d - b) - ((k === 'line' ? 1 : x * x - 1) - b) * (c - a)) < 1e-9); } }
  // d² − m² is never 2, and the Euler characteristic of O(d) is the number of monomials.
  for (let d = -9; d < 10; d++) { for (let m = -9; m < 10; m++) assert.notEqual(selfNumber(d, m), 2); let n = 0; for (let i = 0; i <= d; i++) n += d - i + 1; const e = eulerNumber(d); if (d >= 0) assert.equal(e.chi, n); assert.equal(e.chi, eulerNumber(-3 - d).chi); assert.equal(e.chi, e.h0 + e.h2); assert.equal(e.chi, d * d / 2 + 3 * d / 2 + 1); }
});

test('étale cohomology: branches, roots over finite fields, fixed points, numbers of points and torsion', () => {
  assert.deepEqual([parts(3, [1.5, 0], 1.1), parts(3, [1, 0], 1.1)], [3, 1]);
  assert.deepEqual([rootsModulo(5, 4, 2), rootsModulo(3, 6, 2).count, rootsModulo(7, 4, 2).next.filter((j, i) => i === j).length], [{ count: 4, next: [1, 2, 3, 0] }, 2, 2]);
  assert.deepEqual([cycles([2, 3, 0, 1]), fixedPoints(-2, 3).length, fixedPoints(1, 3), fixedPoints(1, 0), fixedPoints(3, 5).length], [[[0, 2], [1, 3]], 3, [], null, 2]);
  assert.deepEqual([curveNumbers(5, -3, 1), curveNumbers(5, 0, 2), curveNumbers(3, 0, 2), surfaceNumbers(2, 1, 1, 1), surfaceNumbers(2, 1, 1, 2)], [9, 36, 16, 5, 25]);
  const left = (/** @type {number} */ n, /** @type {number} */ p, /** @type {boolean} */ o) => torsion(n, p, o).filter((t) => t[2]).length; assert.deepEqual([left(4, 0, true), left(6, 2, true), left(6, 2, false), left(4, 2, true)], [16, 18, 9, 4]);
});

test('Riemannian geometry: transport, hyperbolic lengths, angle sums against areas, Ricci curvatures', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y) => assert.ok(Math.abs(x - y) < 1e-6, `${x} is not ${y}`);
  for (const phi of [30, 90, 120]) for (const back of [false, true]) { const { at, v } = carried(phi, back, 12); near(at[2], 1); near(Math.atan2(v[1], v[0]), ((back ? -phi : phi) * Math.PI) / 180); }
  near(segment([0, 1], [0, Math.E]), 1); near(apart([0, 1], [0, Math.E]), 1); near(apart([-1.5, 0.5], [1.5, 0.5]), 2 * Math.asinh(3));
  for (const k of [1, -1]) { const { angles, area } = triangle(k, [[-0.5, -0.35], [0.55, -0.3], [0.05, 0.6]]); near((angles.reduce((x, y) => x + y) * Math.PI) / 180 - Math.PI, k * area); }
  near(triangle(1, [[0, 0], [1, 0], [0, 1]]).area, Math.PI / 2); near(triangle(0, [[0, 0], [1, 0], [0, 1]]).area, 2); near(parting(4, Math.PI / 2), 0); near(parting(-1, 1), Math.sinh(1)); near(boxArea([0, 0.25], [1, 0.5]), 2);
  assert.deepEqual(ricci([1, -1, 2]), { ric: [0, 3, 1], scalar: 4 });
});

test('information theory: entropies, divergences, codes and typical sequences against direct sums', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, eps = 1e-9) => assert.ok(Math.abs(x - y) < eps, `${x} is not ${y}`);
  near(entropy([0.5, 0.25, 0.125, 0.125]), 1.75); near(entropy([1, 0]), 0); near(kraft([1, 2, 3, 3]), 1); near(fisher(0.5), 4);
  assert.equal(divergence([0.5, 0.5], [1, 0]), Infinity); near(divergence([1, 0], [0.5, 0.5]), 1);
  for (const a of [0, 0.3, 1]) for (const b of [0, 0.4, 1]) { const J = [(1 - a) / 2, a / 2, b / 2, (1 - b) / 2], y = J[0] + J[2]; near(channel(a, b).info, 1 + entropy([y, 1 - y]) - entropy(J)); }
  for (const [n, p] of [[3, 0.1], [5, 0.2], [7, 0.5]]) { let s = 0; for (let m = 0; m < 2 ** n; m++) { let k = 0; for (let i = 0; i < n; i++) k += (m >> i) & 1; if (2 * k > n) s += p ** k * (1 - p) ** (n - k); } near(wrong(n, p), s); }
  for (const eps of [0.05, 0.1, 0.2]) { const n = 10, H = entropy([0.25, 0.75]); let count = 0, prob = 0; for (let m = 0; m < 2 ** n; m++) { let k = 0; for (let i = 0; i < n; i++) k += (m >> i) & 1; const q = 0.25 ** k * 0.75 ** (n - k); if (Math.abs(-Math.log2(q) / n - H) < eps) { count++; prob += q; } } const t = typical(n, eps); near(t.prob, prob); near(count ? 2 ** (n * t.rate) : 0, count, 1e-6); }
  assert.ok(typical(1000, 0.1).prob > 0.999);
});

test('projective plane: chords, cross-ratios, the plane with seven points, a line and a hyperbola', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} is not ${y}`);
  for (const [a, b, c] of [[1, 2, 0.5], [0, 1, 1], [3, 0, -2]]) for (const [x, y] of chord(a, b, c, 3)) { near(a * x + b * y, c); near(Math.max(Math.abs(x), Math.abs(y)), 3); }
  assert.equal(chord(1, 0, 5, 3), null);
  near(lineRatio([0, 1], [3, 1], [1, 1], [-3, 1]), -1); near(lineRatio([1, 0], [0, 1], [1, 1], [7, 1]), 7);
  for (const s of [-1 / 6, 1 / 3, 1 / 2, 1]) { const f = (/** @type {number} */ x) => /** @type {[number, number]} */ ([x, 1 - s * x]); near(lineRatio(f(0), f(3), f(1), f(2)), 1 / 4); }
  let count = 0, caps4 = 0, caps5 = 0; for (let m = 0; m < 128; m++) { const s = FANO.map((_, i) => i).filter((i) => (m >> i) & 1); if (s.length === 3 && collinear(s[0], s[1], s[2])) count++; if (!triples(s).length) { if (s.length === 4) caps4++; if (s.length === 5) caps5++; } }
  assert.deepEqual([count, caps4, caps5], [7, 7, 0]);
  for (let m = -2; m <= 2; m += 0.5) for (let b = -2.5; b <= 2.5; b += 0.5) { const v = meetings(m, b); assert.equal(v.plane + v.infinity, 2); for (const x of v.xs) near(x * (m * x + b), 1); }
});

test('upper half-plane: distances, lines, angles, the disk and the tile', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), Z = /** @type {[number, number][]} */ ([[0, 1], [2, 2], [-1, 0.5], [3, 1], [0.5, 4]]);
  near(distance([1, 2], [1, 6]), Math.log(3)); near(Math.cosh(distance([0, 1], [2, 1])), 3); assert.deepEqual(semicircle([-1, 1], [2, 2]), { c: 1, r: Math.sqrt(5) }); assert.equal(semicircle([1, 1], [1, 2]), null);
  for (const z of Z) for (const w of Z) {
    if (z === w) continue; const d = distance(z, w);
    for (const g of [[0, -1, 1, 0], [2, 1, 1, 1], [1, -3, 0, 1]]) near(distance(act(g, z), act(g, w)), d, 1e-7);
    // The path between them, added up from short steps, has the length d.
    const s = semicircle(z, w); if (s) { const a = Math.atan2(z[1], z[0] - s.c), b = Math.atan2(w[1], w[0] - s.c), n = 20000; let L = 0; for (let i = 0; i < n; i++) L += Math.abs(b - a) / n / Math.sin(a + ((b - a) * (i + 0.5)) / n); near(L, d, 1e-5); for (const p of arc(z, w)) near(Math.hypot(p[0] - s.c, p[1]), s.r); }
    const u = cayley(z), v = cayley(w), r = Math.hypot(...cayley(z)); assert.ok(r < 1); near(distance(z, [0, 1]), Math.log((1 + r) / (1 - r)), 1e-7);
    near(Math.cosh(d), 1 + (2 * ((u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2)) / ((1 - u[0] ** 2 - u[1] ** 2) * (1 - v[0] ** 2 - v[1] ** 2)), 1e-7);
  }
  // The area under the two vertical sides of the triangle with corners i, 1 + i, i·50 agrees with π minus the angles.
  const T = /** @type {[number, number][]} */ ([[0, 1], [1, 1], [0, 3]]), area = Math.PI - T.reduce((t, p, i) => t + cornerAngle(p, T[(i + 1) % 3], T[(i + 2) % 3]), 0); let sum = 0; const lo = semicircle(T[0], T[1]), hi = semicircle(T[1], T[2]); assert.ok(lo && hi);
  for (let i = 0, n = 20000; i < n; i++) { const x = (i + 0.5) / n; sum += (1 / Math.sqrt(lo.r ** 2 - (x - lo.c) ** 2) - 1 / Math.sqrt(hi.r ** 2 - (x - hi.c) ** 2)) / n; } near(sum, area, 1e-6);
  assert.equal(Array.from({ length: 11 }, (_, i) => 1 + i / 2).sort((a, b) => detour(a) - detour(b))[0], 2); assert.ok(detour(2) > distance([-2, 1], [2, 1])); assert.ok(inTile([0.5, 1]) && !inTile([0.4, 0.8]));
});

test('Galois representations: roots, traces, fixed vectors and numbers of points', () => {
  // The coefficients of a product of factors (1 − q^(k·n))^e, times q.
  const product = (/** @type {[number, number][]} */ factors, size = 64) => { let c = Array(size).fill(0); c[1] = 1; for (const [k, e] of factors) for (let j = 0; j < e; j++) for (let n = k; n < size; n += k) c = c.map((x, i) => x - (i >= n ? c[i - n] : 0)); return c; };
  const weight1 = product([[1, 1], [23, 1]]), weight2 = product([[1, 2], [11, 2]]);
  for (const p of FIRST_PRIMES) {
    for (const f in REP_CUBICS) if (!REP_CUBICS[f].bad.includes(p)) assert.notEqual(rootsOfCubic(f, p).length, 2);
    if (p !== 23) assert.equal(rootsOfCubic('s', p).length - 1, weight1[p]);
    if (p !== 11) assert.equal(p + 1 - pointsModulo('11', p), weight2[p]);
    for (const c in REP_CURVES) if (!REP_CURVES[c].bad.includes(p)) assert.ok((p + 1 - pointsModulo(c, p)) ** 2 < 4 * p);
    if (p % 4 === 3) assert.equal(pointsModulo('32', p), p + 1);
    if (p !== 11) assert.equal(pointsModulo('11', p) % 5, 0); if (p !== 2 && p !== 7) assert.equal(pointsModulo('14', p) % 6, 0);
  }
  for (const [u, v] of /** @type {[[number, number], [number, number]][]} */ ([[[1, 0], [0, 2]], [[1, 1], [1, -1]], [[2, 1], [-1, 1]]])) { const m = inBasis([0, -1, 1, -1], u, v); assert.ok(Math.abs(m[0] + m[3] + 1) < 1e-9 && Math.abs(m[0] * m[3] - m[1] * m[2] - 1) < 1e-9); }
  for (let i = 0; i < 81; i++) { const m = [0, 1, 2, 3].map((k) => Math.floor(i / 3 ** k) % 3), n = fixedVectors(m).length, d = (((1 - m[0]) * (1 - m[3]) - m[1] * m[2]) % 3 + 3) % 3; assert.equal(n > 1, d === 0); }
  assert.deepEqual([1, 2, 3, 4].map((k) => powerTrace(-2, 2, k)), [-2, 0, 4, -8]); for (const a of [-2, -1, 0, 1, 2]) for (let k = 1; k < 9; k++) assert.equal((2 ** k + 1 - powerTrace(a, 2, k)) % (3 - a), 0);
  for (const g in INERTIA) { let t = 0; for (const f of INERTIA[g].maps) t += f([1, 0])[0] + f([0, 1])[1]; assert.ok(Math.abs(t / INERTIA[g].maps.length - INERTIA[g].dim) < 1e-9); const v = average(g, [0.5, 0.8]); for (const f of INERTIA[g].maps) assert.ok(Math.hypot(f(v)[0] - v[0], f(v)[1] - v[1]) < 1e-9); }
});

test('convex optimization: separation, conjugates, multipliers, bounds and the central path', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), grid = Array.from({ length: 1601 }, (_, i) => i / 100 - 8);
  // Two sets of the figure can be separated by some line exactly if they have no common inner point.
  for (const c of /** @type {[number, number][]} */ ([[1.5, 1], [0.5, 0], [0, 0], [-1.5, 2], [0, 2]])) { let best = -Infinity; for (let i = 0; i < 3600; i++) { const { disk, square } = spans((i * Math.PI) / 1800, c); best = Math.max(best, square[0] - disk[1]); } if (setGap(c) > -1e-9) near(best, setGap(c), 1e-4); else assert.ok(best < 0); }
  assert.ok(chordGap('cub', -2, 0)[0] < 0 && chordGap('cub', 0, 2)[0] > 0 && chordGap('sq', -1, 2)[0] > 0);
  for (const f in PAIRS) for (const y of [-1, -0.5, 0.5, 1, 1.5]) if (PAIRS[f].star(y) < Infinity) near(Math.max(...grid.map((x) => y * x - PAIRS[f].f(x))), PAIRS[f].star(y), 1e-3);
  for (const x of [-1, 0, 1, 2, 3]) for (let i = -8; i <= 12; i++) { const g = i / 4, [a, b] = slopesAt(x); assert.equal(grid.every((t) => bent(t) >= bent(x) + g * (t - x) - 1e-9), g >= a && g <= b); }
  const normals = [[-1, 0], [0, -1], [1, 1]], slack = (/** @type {number[]} */ p) => [p[0], p[1], 3 - p[0] - p[1]];
  for (let i = -2; i <= 8; i++) for (let j = -2; j <= 8; j++) { const q = /** @type {[number, number]} */ ([i / 2, j / 2]), { p, l } = nearestInTriangle(q); for (const k of [0, 1]) near(q[k] - p[k], l.reduce((s, x, n) => s + x * normals[n][k], 0)); l.forEach((x, n) => { assert.ok(x >= 0 && slack(p)[n] >= -1e-9); near(x * slack(p)[n], 0); }); }
  for (const k in PRICES) { const { t, u, best, bound } = PRICES[k], U = grid.filter((x) => x >= u[0] && x <= u[1]); near(Math.min(...U.filter((x) => x <= 0).map(t)), best, 1e-9); for (const l of [0, 0.5, 1, 2]) near(Math.min(...U.map((x) => t(x) + l * x)), bound(l), 1e-3); }
  assert.ok(psd(-0.5, -0.5, -0.5) && psd(-1, -1, 1) && !psd(-1, -1, -1) && !psd(-0.75, -0.75, -0.75)); near(descent(0.4)[2][1], 2 * 0.36); for (const y of [-2.5, 0.5, 3]) for (const l of [0.5, 1, 2]) near(grid.reduce((a, x) => ((x - y) ** 2 / 2 + l * Math.abs(x) < (a - y) ** 2 / 2 + l * Math.abs(a) ? x : a)), shrink(y, l), 1e-9);
  for (const [c, best] of /** @type {[[number, number], number][]} */ ([[[-1, -2], -6], [[1, 1], 0], [[-1, 0], -3]])) for (const m of [4, 0.5, 0.01]) { const z = centralPoint(c, m), L = slack(z).map((s) => m / s); for (const k of [0, 1]) near(c[k] + L.reduce((s, x, n) => s + x * normals[n][k], 0), 0); const d = c[0] * z[0] + c[1] * z[1] - best; assert.ok(d > 0 && d <= 3 * m); }
  for (let r = 1; r <= 20; r++) assert.ok(Math.abs(noisy(r, RULES.k)[60]) <= 1);
});

test('symplectic manifolds: flows, brackets, shadows and common points', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), h = 1e-5, D = (/** @type {(z: [number, number]) => number} */ f, /** @type {[number, number]} */ [q, p]) => [(f([q + h, p]) - f([q - h, p])) / (2 * h), (f([q, p + h]) - f([q, p - h])) / (2 * h)];
  const spots = /** @type {[number, number][]} */ ([[1, 0], [2, 1], [-1.5, 0.5], [0.5, -2]]);
  // The fields are those of the energies: q' = dH/dp, p' = -dH/dq. The flows keep the energy and the area.
  for (const k of ['spring', 'hill', 'pendulum']) { const { v } = FLOWS[k], H = /** @type {any} */ (FLOWS[k].H); for (const z of spots) { const [a, b] = D(H, z), w = v(z); near(w[0], b, 1e-6); near(w[1], -a, 1e-6); near(H(flowPath(/** @type {any} */ (v), z, 2).at(-1)), H(z), 1e-5); } }
  const disk = Array.from({ length: 96 }, (_, i) => /** @type {[number, number]} */ ([1.2 + Math.cos((i * Math.PI) / 48) / 2, Math.sin((i * Math.PI) / 48) / 2])), after = (/** @type {string} */ k, /** @type {number} */ t) => signedArea(disk.map((z) => /** @type {[number, number]} */ (flowPath(/** @type {any} */ (FLOWS[k].v), z, t).at(-1))));
  near(after('hill', 0.7), signedArea(disk), 1e-6); near(after('pendulum', 5), signedArea(disk), 2e-3); near(after('friction', 6), signedArea(disk) * Math.exp(-1.5), 1e-5);
  const text = /** @type {Record<string, [(z: [number, number]) => number, (z: [number, number]) => number]>} */ ({ squares: [([q]) => q * q, ([, p]) => p * p], energy: [([q, p]) => (q * q + p * p) / 2, ([q, p]) => q * p], same: [([q, p]) => (q * q + p * p) / 2, ([q, p]) => (q * q + p * p) ** 2 / 8] });
  for (const k in BRACKETS) for (const z of spots) { const { X, Y, b } = BRACKETS[k], [f, g] = text[k], F = D(f, z), G = D(g, z); near(X(z)[0], F[1], 1e-5); near(X(z)[1], -F[0], 1e-5); near(Y(z)[0], G[1], 1e-5); near(Y(z)[1], -G[0], 1e-5); near(b(z), omega(X(z), Y(z)), 1e-9); near(b(z), F[0] * G[1] - F[1] * G[0], 1e-4); }
  for (const k in FORCES) { const s = [1, 0.5, 0.5, 1], a = FORCES[k].v(s), G = D(([x, y]) => FORCES[k].V(x, y), [1, 0.5]); near(a[2], -G[0], 1e-5); near(a[3], -G[1], 1e-5); const d = Math.abs(spin(flowPath(FORCES[k].v, s, 3).at(-1) ?? []) - spin(s)); assert.equal(d > 1e-4, k === 'narrow'); }
  // The shadow of a ball under a linear map from the two rows of its matrix; the symplectic one never gets smaller.
  for (const s of [0.5, 1, 2]) for (const k of [0, 0.5, 1]) { const rows = [[s, 0, s * k, 0], [0, 1 / s, 0, 0]], len = rows.map((r) => Math.hypot(...r)), got = shadow('symplectic', s, k); near(got[0], len[0]); near(got[1], len[1]); assert.ok(got[0] * got[1] >= 1 - 1e-12); const flat = shadow('volume', s, k); near(flat[0], Math.hypot(s, s * k)); near(flat[1], s); }
  for (const a of [-1, 0, 0.5, 1]) for (const b of [-1, 0, 0.5, 1]) for (const c of [-1, 0, 0.75, 1]) { if (!a && !b && !c) continue; const f = cylinderCurve(a, b, c), { q, clean } = cylinderZeros(a, b, c); for (const x of q) near(f(x), 0); if (clean) { let n = 0; for (let i = 0; i < 4000; i++) if (f(((i + 0.5) * Math.PI) / 2000) * f(((i + 1.5) * Math.PI) / 2000) < 0) n++; assert.equal(n, q.length); } if (!c) assert.ok(q.length >= 2); }
});

test('algebraic curves: genus, orders, lines, covers and pinched surfaces', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(planeGenus), [0, 0, 1, 3, 6, 10]);
  // A function has as many zeros as poles, and y² = f gives the orders of f.
  for (const k of [[1, 0, 0, 0], [0, -1, 1, 1], [1, 1, -1, -1]]) assert.equal(orders(k).reduce((s, x) => s + x, 0), 0);
  assert.deepEqual(orders([0, 0, 0, 2]), orders([1, 1, 1, 0]).map((x, i) => x + (i < 2 ? 2 : i === 5 ? -4 : 0)));
  // Exactly g orders are missing, all below 2g, and Riemann-Roch holds above 2g - 2 and with K = (2g - 2)P.
  for (let g = 1; g <= 4; g++) { const gaps = Array.from({ length: 30 }, (_, n) => n).filter((n) => !monomial(g, n)); assert.equal(gaps.length, g); assert.ok(gaps.every((n) => n < 2 * g)); for (let n = 0; n <= 2 * g - 2; n++) assert.equal(ell(g, n) - ell(g, 2 * g - 2 - n), n + 1 - g); for (let n = 2 * g - 1; n < 20; n++) assert.equal(ell(g, n), n + 1 - g); for (let n = 0; n <= 2 * g - 2; n++) assert.equal(forbidden(g, n, ell(g, n)), ''); }
  assert.equal(forbidden(4, 2, 3), 'clifford'); assert.equal(forbidden(4, 6, 2), 'partner'); assert.equal(forbidden(4, 0, 2), 'zero');
  // The common points of the lines lie on the quartic, and on a bitangent the quartic keeps its sign.
  for (const z of oval()) near(quartic(z), 0, 1e-9);
  for (const way of ['flat', 'slope']) { let two = 0; for (const b of OFFSETS[way]) { const at = (/** @type {number} */ x) => quartic([x, way === 'flat' ? b : x + b]), M = meetQuartic(way, b); let turns = 0; for (let i = 0; i < 6000; i++) if (at(-1.5 + i / 2000 + 1e-5) * at(-1.5 + (i + 1) / 2000 + 1e-5) < 0) turns++; assert.equal(M.filter((p) => p.m === 1).length, turns); for (const p of M) near(quartic(p.z), 0, 1e-8); if (M.length === 2 && M.every((p) => p.m === 2)) two++; } assert.equal(two, 2); }
  for (const [r, s] of [[-1.5, 0.5], [1, 1], [0, 2], [0.5, 0.5]]) assert.equal(zerosOf(r, s, [-3, -2, -1, 0, 1, 2, 3]).reduce((n, p) => n + p.points * p.order, 0), 4);
  for (let n = 3; n <= 9; n++) { const { all, over, g } = doubleCover(n); assert.equal(all, n + 2 - over); assert.equal(2 * g - 2, -4 + all); }
  near(poly(3, [1, 2]), 2);
  // The genus of the pieces, the nodes and the closed ways of the graph give 3, and every piece is stable.
  for (let m = 0; m < 64; m++) { const { pieces, nodes } = pinch(Array.from({ length: 6 }, (_, i) => !!(m & (1 << i)))); assert.equal(pieces.reduce((s, p) => s + p.g, 0) + nodes.length - pieces.length + 1, 3); for (const p of pieces) assert.ok(Number.isInteger(p.g) && p.g >= 0 && 2 * p.g - 2 + p.holes > 0); }
});

test('morphisms and fiber products: zeros, pairs, fibers and limits', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The zeros of t^3 - m t^2 - c: they are zeros, and at t = 0 the order is never 1.
  for (let m = -1.5; m <= 1.5; m += 0.5) for (let c = -1; c <= 1; c += 0.5) { const Z = cubicZeros(m, c), n = Z.reduce((s, z) => s + z.k, 0); assert.ok(n === 1 || n === 3); for (const { t, k } of Z) { near(t ** 3 - m * t * t - c, 0); near(3 * t * t - 2 * m * t, k > 1 ? 0 : 3 * t * t - 2 * m * t); if (Math.abs(t) < 1e-9) assert.ok(k >= 2); } assert.equal(Z.some((z) => Math.abs(z.t) < 1e-9), c === 0); }
  // Three points on each side: seven and eight pairs never occur.
  const T = [0, 1, 2].flatMap((a) => [0, 1, 2].flatMap((b) => [0, 1, 2].map((c) => [a, b, c]))), seen = new Set(T.flatMap((X) => T.map((Y) => samePairs(X, Y)))); assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 9]);
  for (const c of [-1, 0, 1.5]) for (const s of [-1, 0, 1, 1.5, 4]) for (const [x, y] of overS(s, c)) { near(x * x, s); near(y * y + c, s); }
  assert.deepEqual([overS(1, 1).length, overS(2, 1).length, overS(0, 1).length, overS(0, 0).length], [2, 4, 0, 1]);
  for (const p of [2, 3, 5, 7, 11]) for (let a = 0; a < 7; a++) { const n = Array.from({ length: p }, (_, x) => x).filter((x) => (x * x - a) % p === 0).length; assert.equal(n, { two: 2, one: 0, double: 1 }[fiberOver(p, a)]); }
  assert.deepEqual([-1, 0, 1].map((n) => ['line', 'two', 'proj'].map((s) => arcLimits(s, n))), [[0, 0, 1], [1, 1, 1], [1, 2, 1]]);
});

test('Sobolev spaces: integration by parts, powers, inclusions, potentials and energies', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-4) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  for (const x of [-0.7, 0.1, 0.5]) near((smoothBump(x + 1e-5) - smoothBump(x - 1e-5)) / 2e-5, bumpSlope(x));
  // Without a jump the two integrals agree; for the step the first one is the value at 0.
  for (const a of [0, 0.3, -0.5, 1]) for (const [k, e] of /** @type {[string, number][]} */ ([['abs', 0], ['abs', 0.25], ['step', 0.25], ['step', 0]])) { const { f, d } = smoothed(k, e), left = -integral((x) => f(x) * bumpSlope(x - a), a - 1, a + 1), right = integral((x) => d(x) * smoothBump(x - a), a - 1, a + 1); near(left, k === 'step' && !e ? smoothBump(a) : right, 1e-3); }
  // |x|^α lies in W^{1,p} exactly if (α − 1)p > −n.
  for (let a = -4; a <= 4; a++) for (const p of [1, 2, 3, 4]) for (const n of [1, 2, 3]) if (a) { const R = powerIn(a / 4, p, n); assert.equal(R.u && R.du, (a / 4 - 1) * p > -n); }
  assert.deepEqual([inclusion(3, 3, 1, 1, 0), inclusion(3, 3, 1, 2, 0), inclusion(2, 3, 1, 1, 0), inclusion(3, 6, 1, 3, 0), inclusion(3, 3, 1, 3, 1), inclusion(3, 3, 1, 4, 1), inclusion(1, 1, 0, 6, 1)], ['edge', 'compact', 'compact', 'no', 'same', 'edge', 'no']);
  // The value at the end is bounded by both integrals.
  for (const v of [[1, 1, 1], [0, 0, 0], [0.7, 0.5, 0.2], [0.4, 0.1, 0]]) { const [a, b] = lineNorms([1, ...v, 0]); assert.ok(4 * a * b >= 1); }
  near(lineNorms([1, 0.75, 0.5, 0.25, 0])[0], 1 / 3); near(lineNorms([1, 0.75, 0.5, 0.25, 0])[1], 1);
  // The slope of the potential times the area factor is the charge inside.
  for (const n of [1, 2, 3]) for (const [e, r] of [[1, 0.5], [0.5, 1], [2, 1.5]]) near(((potential(n, e, r + 1e-5).u - potential(n, e, r - 1e-5).u) / 2e-5) * r ** (n - 1), potential(n, e, r).share);
  // No broken line on the grid beats the solution.
  const G = Array.from({ length: 9 }, (_, i) => i / 4); for (const k of ['even', 'point']) { const all = G.flatMap((a) => G.flatMap((b) => G.map((c) => stringEnergy(k, [a, b, c])))); near(Math.min(...all), stringEnergy(k, BEST[k])); } assert.deepEqual([stringEnergy('even', BEST.even), stringEnergy('point', BEST.point)], [-2.5, -2]);
});

test('Frobenius: factors modulo p, prime ideals, classes and the cubic of discriminant -23', () => {
  // The types from the Frobenius map agree with the factors that a search finds, and the factors multiply to the polynomial.
  for (const k of Object.keys(POLY)) for (const p of SMALL) { const F = factorsMod(k, p), prod = F.reduce((a, b) => { const c = Array.from({ length: a.length + b.length - 1 }, () => 0); a.forEach((x, i) => b.forEach((y, j) => { c[i + j] = (c[i + j] + x * y) % p; })); return c; }, [1]); assert.deepEqual(prod, [...POLY[k].low, 1].map((c) => (((c % p) + p) % p) + 0)); if (!POLY[k].bad.includes(p)) assert.deepEqual(F.map((f) => f.length - 1).sort(), shape(k, p)); }
  for (const p of SMALL) { assert.notEqual(factorsMod('eighth', p).length, 1); for (const [k, n] of /** @type {[string, number][]} */ ([['cubic', 6], ['radical', 6], ['eighth', 4]])) { const { e, f, r } = idealsAbove(k, p); assert.equal(e * f * r, n); if (k === 'cubic') assert.ok(r > 1); } }
  assert.deepEqual([frobeniusOrbit(16, 2, 1), frobeniusOrbit(16, 2, 5), frobeniusOrbit(16, 2, 0), frobeniusOrbit(9, 3, 1)], [[1, 2, 4, 8], [5, 10], [0], [1, 3]]);
  assert.deepEqual([moves(5, 'c'), moves(7, 'a'), moves(7, 'r'), moves(2, 'r')], [[0, 2, 1], [1, 0], [0, 1], [0]]); for (const s of ['a', 'b', 'c', 'r', 's']) assert.ok(moves(31, s).every((j, i) => i !== j));
  // The shares come close to the shares in the group.
  for (const k of Object.keys(TYPES)) shares(k, 5000).forEach((h, i) => assert.ok(Math.abs(h - TYPES[k][i][1]) < 0.02)); assert.equal(shares('eighth', 5000)[2], 0); assert.equal(shares('cubic', 50)[0], 0);
  const good = (/** @type {string} */ k) => Array.from({ length: 22 }, (_, i) => i + 3).filter((m) => splitClasses(k, m).every(([, s]) => s !== 'some')); assert.deepEqual([good('five'), good('two'), good('cubic')], [[5, 10, 15, 20], [8, 16, 24], []]);
  // The number of roots, the coefficients of the eta product and the two forms agree.
  const a = etaForm(300); for (const p of primesTo(300)) { if (p === 23) continue; assert.equal(splitRoots(p), 1 + a[p]); const by = (/** @type {string} */ k) => Array.from({ length: 51 * 31 }, (_, i) => [(i % 51) - 25, Math.floor(i / 51) - 15]).some(([x, y]) => quadraticForm(k, x, y) === p); assert.equal(by('main'), splitRoots(p) === 3); assert.equal(by('other'), splitRoots(p) === 0); }
});

test('Lie algebras: the loop, ad and the Killing form, the two series, roots, weights and diagrams', () => {
  // The gap of the loop is t² [X, Y]p plus terms with t³: half the time, at least a third less error.
  for (const k of Object.keys(TWO_FLOWS)) { const p = /** @type {[number, number]} */ ([1, -0.5]), [a, b, c, d] = commutator(TWO_FLOWS[k].X, TWO_FLOWS[k].Y), off = (/** @type {number} */ t) => { const w = way(k, t, p); return Math.hypot((w[4][0] - p[0]) / t ** 2 - a * p[0] - b * p[1], (w[4][1] - p[1]) / t ** 2 - c * p[0] - d * p[1]); }; assert.ok(off(0.05) <= 0.66 * off(0.1) + 1e-9); assert.ok(off(0.01) < 0.05); }
  // ad [x, y] = ad x ad y − ad y ad x, and B(x, x) = 8(b² + ac).
  const mult = (/** @type {number[][]} */ m, /** @type {number[][]} */ n) => m.map((r) => [0, 1, 2].map((j) => r.reduce((s, x, i) => s + x * n[i][j], 0))), apply = (/** @type {number[][]} */ m, /** @type {number[]} */ v) => m.map((r) => r.reduce((s, x, i) => s + x * v[i], 0));
  for (const x of [[1, 0, 0], [2, -1, 1], [0, 1, -2]]) for (const y of [[0, 0, 1], [1, 1, 1]]) { const A = ad(x[0], x[1], x[2]), B = ad(y[0], y[1], y[2]), z = apply(A, y), P = mult(A, B), Q = mult(B, A); assert.deepEqual(ad(z[0], z[1], z[2]), P.map((r, i) => r.map((v, j) => v - Q[i][j] + 0))); assert.equal(killing(x[0], x[1], x[2]), 8 * (x[1] ** 2 + x[0] * x[2])); }
  // Triangular matrices, and a choice that is not closed.
  const strict = twoSeries([1, 2, 5]), upper = twoSeries([0, 1, 2, 4, 5, 8]), open = twoSeries([1, 5]); assert.deepEqual([strict.derived, strict.central], [[3, 1, 0], [3, 1, 0]]); assert.deepEqual([upper.derived, upper.central], [[6, 3, 1, 0], [6, 3, 3]]); assert.deepEqual([open.closed, open.missing], [false, [2]]);
  // The value of a root is the scalar product of its arrow with h, and 0, 2 or 6 roots vanish at a point.
  assert.equal(DIAGONAL.length, 19); for (const h of DIAGONAL) { const zeros = ROOTS_SL3.filter(([i, j]) => { const a = spot([0, 1, 2].map((q) => +(q === i) - +(q === j))), z = spot(h); assert.ok(Math.abs(a[0] * z[0] + a[1] * z[1] - (h[i] - h[j])) < 1e-9); return h[i] === h[j]; }).length; assert.ok([0, 2, 6].includes(zeros)); }
  assert.deepEqual([intoParts([0, 0, 1, 0, 2, 0, 1, 0, 0]), intoParts([0, 1, 0, 0, 0, 0, 0, 1, 0]), intoParts([1, 0, 1, 0, 1, 0, 1, 0, 1])], [[1, 0, 1, 0, 0], null, [0, 0, 0, 0, 1]]);
  // The three root systems: whole numbers, products below 4, and every reflection keeps the set.
  for (const R of Object.values(RANK2)) for (const a of R) for (const b of R) { const n = cartan(b, a), m = [b[0] - n * a[0], b[1] - n * a[1]]; assert.ok(Number.isInteger(n)); assert.ok(R.some((c) => Math.hypot(c[0] - m[0], c[1] - m[1]) < 1e-6)); assert.ok(n * cartan(a, b) < 4 || Math.abs(a[0] * b[1] - a[1] * b[0]) < 1e-9); }
  // The determinant of the Cartan matrix with three arms, by elimination, is positive exactly for the listed types.
  for (let p = 1; p < 5; p++) for (let q = 1; q < 7; q++) for (let r = 1; r < 4; r++) { const n = p + q + r - 2, M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 2 : 0))); let at = 1; for (const k of [p, q, r]) for (let j = 1, last = 0; j < k; j++, last = at++) M[at][last] = M[last][at] = -1; let D = 1; for (let i = n - 1; i >= 0; i--) { D *= M[i][i]; for (let j = 0; j < i; j++) { const f = M[j][i] / M[i][i]; for (let c = 0; c < n; c++) M[j][c] -= f * M[i][c]; } } assert.ok(Math.abs(D - armsDet([p, q, r])) < 1e-6 * (1 + Math.abs(D))); assert.equal(armsDet([p, q, r]) > 0, armsType([p, q, r]) !== ''); }
  assert.deepEqual([[2, 3, 5], [2, 2, 3], [1, 2, 2]].map((k) => armsType(k)), ['E_8', 'D_5', 'A_3']);
});

test('Harmonic analysis: partial sums, transforms, convolutions, spreads, Poisson, heat and characters', () => {
  const integral = (/** @type {(x: number) => number} */ f, /** @type {number} */ a, /** @type {number} */ b, n = 4000) => { let s = 0; for (let i = 0; i < n; i++) s += f(a + ((i + 0.5) * (b - a)) / n); return (s * (b - a)) / n; };
  // The first maximum of the sum near the jump, and its height above 2/π times the sine integral of π.
  for (let m = 1; m < 13; m++) { const { x, y } = peak(m), at = (/** @type {number} */ u) => PERIODIC.jump.sum(u, m); assert.ok(y >= at(x - 1e-4) && y >= at(x + 1e-4) && y > 1.1789); for (let i = 1; i < 20; i++) assert.ok(at((x * i) / 20) < y); }
  // The transforms by integration, and the rule for a convolution.
  for (const B of Object.values(BUMPS)) for (const a of [0.5, 1, 1.5]) for (const s of [0, 0.25, 1, 2.5]) assert.ok(Math.abs(B.hat(s, a) - integral((x) => B.f(x, a) * Math.cos(2 * Math.PI * s * x), -a, a)) < 1e-3);
  for (const x of [-1.5, 0, 0.5, 2]) assert.ok(Math.abs(overlap(x, 1, 3) - integral((y) => +(Math.abs(y) <= 0.5) * +(Math.abs(x - y) <= 1.5), -3, 3)) < 5e-3);
  assert.ok(Math.abs(DECAY.corner.hat(0.7) - integral((x) => 2 * Math.exp(-2 * Math.PI * x) * Math.cos(1.4 * Math.PI * x), 0, 6)) < 1e-4);
  // The spreads by integration; the product is never below 1/4π.
  for (const F of Object.values(SPREAD)) { const n = integral((x) => F.f(x) ** 2, -8, 8), d = Math.sqrt(integral((x) => x * x * F.f(x) ** 2, -8, 8) / n); assert.ok(Math.abs(d - F.dx) < 1e-3); assert.ok(4 * Math.PI * F.dx * F.ds > 1 - 1e-9); }
  for (const k of ['gauss', 'wave']) { const F = SPREAD[k], n = integral((x) => F.hat(x) ** 2, -8, 8); assert.ok(Math.abs(Math.sqrt(integral((x) => x * x * F.hat(x) ** 2, -8, 8) / n) - F.ds) < 1e-3); }
  assert.ok(Math.abs(SPREAD.tent.ds ** 2 - integral((x) => 1, -1, 1) / (4 * Math.PI ** 2) / integral((x) => SPREAD.tent.f(x) ** 2, -1, 1)) < 1e-4);
  for (const t of [0.25, 0.5, 1, 2, 4]) { const [a, b] = thetaSums(t); assert.ok(Math.abs(a - b) < 1e-12); }
  assert.ok(Math.abs(erf(1) - 0.8427007929) < 1e-9 && Math.abs(erf(3) - 0.9999779095) < 1e-9 && Math.abs(erf(2.5) - erf(2.5000001)) < 1e-7);
  // Heat: the total stays 2, the temperature is positive everywhere, and two hills become one.
  for (const k of ['one', 'two']) for (const t of [0.125, 1, 2]) { assert.ok(Math.abs(integral((x) => warmth(k, x, t), -20, 20) - 2) < 1e-6); assert.ok(warmth(k, 4, t) > 0); } assert.deepEqual([tops('one', 1), tops('two', 0.125), tops('two', 2)], [1, 2, 1]); assert.ok(warmth('one', 0, 1) > 0.5 && warmth('one', 0, 1.125) < 0.5);
  for (let n = 2; n < 9; n++) for (let k = 0; k < n; k++) { let s = 0; for (let j = 0; j < n; j++) s += Math.cos((2 * Math.PI * j * k) / n); assert.ok(Math.abs(s - (k ? 0 : n)) < 1e-9); assert.equal(n % characterValues(n, k).length, 0); }
});

test('random walks: laws, distances, eigenvalues, bottlenecks, couplings, the rule of Metropolis', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), same = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.forEach((x, i) => near(x, b[i]));
  const W = walk(5, HOUSE); same(law([0.2, 0.2, 0.3, 0.2, 0.1], W, 1)[1], [0.2, 0.2, 0.3, 0.2, 0.1]); near(law(only(5, 3), W, 3)[3][4], 1 / 3); assert.ok(law(only(5, 0), W, 3)[3].every((x) => x > 0));
  // The distance is the best difference over all sets.
  let best = 0; for (let s = 0; s < 64; s++) best = Math.max(best, TELL[0].reduce((t, x, i) => t + ((s >> i) & 1 ? x - TELL[1][i] : 0), 0)); near(best, 0.35); near(apartWalk(TELL[0], TELL[1]), 0.35);
  // Without rest the walk on a ring of 6 keeps the distance 1/2; of the rests in tenths only 0.2 is below 0.005 after 10 steps.
  const d = (/** @type {number} */ n, /** @type {number} */ p, /** @type {number} */ t) => apartWalk(law(only(n, 0), ringWalk(n, p), t)[t], Array(n).fill(1 / n)); for (const t of [3, 10, 41]) near(d(6, 0, t), 0.5); assert.ok(d(5, 0, 40) < 0.01);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((p) => d(6, p / 10, 10) < 0.005), [2]);
  same(eigenvalues(ringWalk(8, 0.5)), [0, 1, 1, 2, 2, 3, 3, 4].map((k) => (1 + Math.cos((Math.PI * k) / 4)) / 2));
  // The two groups: all bridges, one bridge between stars, and Cheeger's inequality for every graph without a lonely point.
  near(gap(8, EDGES), 0.25); near(gap(8, EDGES.filter((_, i) => [0, 1, 2, 6, 7, 8, 12].includes(i))), 0.125); assert.ok(gap(8, EDGES.slice(0, 13)) < 0.06);
  for (let s = 1; s < 1 << 16; s += 97) { const E = EDGES.filter((_, i) => (s >> i) & 1); if (new Set(E.flat()).size < 8) continue; const g = gap(8, E), [phi] = bottleneck(8, E); assert.ok(g <= 2 * phi + 1e-9 && g >= (phi * phi) / 2 - 1e-9); }
  // Walkers who have not met bound the distance, for each rule.
  const R = ringWalk(8, 0.5); for (const k of [1, 2, 4]) { const x = law(only(8, 0), R, 40), y = law(only(8, k), R, 40); for (const rule of ['alone', 'turns', 'same']) unmet(8, k, rule, 40).forEach((u, t) => assert.ok(u >= apartWalk(x[t], y[t]) - 1e-9)); near(unmet(8, k, 'turns', 2000).reduce((a, u) => a + u, 0), k * (8 - k), 1e-6); }
  // Two decks in opposite order need five different cards.
  const up = [1, 2, 3, 4, 5, 6], down = [6, 5, 4, 3, 2, 1], moved = (/** @type {number[]} */ deck, /** @type {number[]} */ cs) => cs.reduce(toTop, deck); assert.deepEqual(moved(up, [1, 2, 3, 4, 5]), moved(down, [1, 2, 3, 4, 5])); assert.notDeepEqual(moved(up, [1, 2, 3, 4]), moved(down, [1, 2, 3, 4]));
  const Z = HILLS.reduce((a, b) => a + b, 0), goal = HILLS.map((x) => x / Z), far = (/** @type {number} */ r, /** @type {number} */ t) => apartWalk(law(only(12, 2), metropolis(HILLS, r), t)[t], goal); for (let r = 1; r < 12; r++) same(law(goal, metropolis(HILLS, r), 1)[1], goal);
  assert.ok(far(1, 100) > 0.3 && far(2, 100) < 0.3 && far(7, 20) < 0.01 && far(6, 20) > 0.01);
});

test('mathematical statistics: errors, likelihoods, variances, tests, intervals, posteriors, the delta method', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), h = 1e-4, inside = (/** @type {(x: number) => number} */ f, /** @type {number} */ a, /** @type {number} */ b, n = 4000) => { let s = 0; for (let i = 0; i < n; i++) s += f(a + ((i + 0.5) * (b - a)) / n); return (s * (b - a)) / n; };
  near(error(1, 4, 1.7), 0.25); near(error(0.5, 1, 1), 0.5); for (const t of [-2, 0, 1]) assert.ok(error(1.1, 4, t) > 0.25);
  // The best bell has the mean of the data and the mean square of the distances from it.
  for (const s of [0.5, 1, 2]) for (const m of [0.9, 1.1]) assert.ok(loglik(m, s) < loglik(1, s)); const top = loglik(1, Math.sqrt(2.3)); assert.ok(top < -9.1 && loglik(1, 1.5) > -9.2 && loglik(1, 1.4) < top && loglik(1, 1.6) < top);
  near(relative(0.7, 40), 1); near(relative(0.5, 10), (0.5 / 0.7) ** 7 * (0.5 / 0.3) ** 3); assert.ok(Math.abs(relative(0.86, 10) - relative(0.5, 10)) < 0.02 && relative(0.6, 160) < 0.1 && relative(0.6, 40) > 0.1);
  // The variances of the mean, the median and the middle, integrated from the density of the order statistics.
  const F = { normal: [normalBell, normalBelow, 8], peak: [(/** @type {number} */ x) => Math.exp(-Math.abs(x)) / 2, (/** @type {number} */ x) => (x < 0 ? Math.exp(x) / 2 : 1 - Math.exp(-x) / 2), 30], flat: [(/** @type {number} */ x) => (Math.abs(x) < 1 ? 0.5 : 0), (/** @type {number} */ x) => Math.max(0, Math.min(1, (x + 1) / 2)), 1] };
  for (const k in F) { const [f, G, L] = /** @type {any} */ (F)[k]; for (const n of [5, 25, 101]) { const v = /** @type {any} */ (SPREADS)[k].of[n], m = (n - 1) / 2; let c = n; for (let i = 1; i <= m; i++) c *= (m + i) / i;
    near(v[0], inside((x) => x * x * f(x), -L, L), 1e-3); near(v[1], n * inside((x) => x * x * f(x) * c * (G(x) * (1 - G(x))) ** m, -L, L), 2e-3);
    if (n === 5) near(v[2], n * inside((x) => inside((y) => ((x + y) / 2) ** 2 * n * (n - 1) * (G(y) - G(x)) ** (n - 2) * f(x) * f(y), x, L, 200), -L, L, 400), 0.03); } }
  // No set of outcomes with a false alarm of at most 0.1 has more than the power 0.5.
  for (let s = 0; s < 64; s++) { const of = HYPOTHESES.map((p) => p.reduce((t, x, i) => t + ((s >> i) & 1 ? x : 0), 0)); assert.ok(of[0] > 0.1 + 1e-9 || of[1] < 0.5 + 1e-9); }
  near(errors(0.5, 16)[0], normalBelow(-2)); near(errors(0.5, 16)[1], normalBelow(-2)); for (let c = -0.5; c < 1.5; c += 0.05) assert.ok(Math.max(...errors(c, 9)) > 0.05); assert.ok(errors(0.85, 4)[0] < 0.05 && errors(0.85, 4)[1] < 0.4);
  for (const k in LEVELS) { const z = /** @type {any} */ (LEVELS)[k]; near(2 * normalBelow(z) - 1, +k / 100, 1e-5); let miss = 0; for (let s = 1; s <= 200; s++) miss += draws(s).filter((x) => Math.abs(x) > z).length; near(miss / 4000, 1 - +k / 100, 0.02); }
  near(hump(8, 2, 7 / 8), 1); near(hump(3, 5, 0.6) / hump(3, 5, 0.2), (0.6 / 0.2) ** 2 * (0.4 / 0.8) ** 4);
  for (const k in TURNS) { const { g, slope } = /** @type {any} */ (TURNS)[k]; for (const p of [0.1, 0.4, 0.9]) { near((g(p + h) - g(p - h)) / (2 * h), slope(p), 1e-5); near(exactSpread(g, p), (slope(p) * Math.sqrt(p * (1 - p))) / 10, 0.003); } }
});

test('statistical learning: risks, lucky rules, labelings, growth, random signs, bias and variance, prices for weights', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  const S = examples(3, 40000); for (const a of [0.1, 0.5, 0.8]) near(errorShare(S, a), cutRisk(a), 0.01); for (let s = 1; s <= 5; s++) { const T = examples(s, 10), b = bestCut(T); for (const a of CUTS) assert.ok(errorShare(T, a) >= b.low - 1e-9 && Math.abs(errorShare(T, a) - cutRisk(a)) <= b.off + 1e-9); assert.ok(cutRisk(b.at) <= 0.2 + 2 * b.off + 1e-9); }
  for (let s = 1; s <= 8; s++) { const g = guesses(s, 1000, 500); assert.ok(Math.min(...g) >= 0.4 && Math.max(...g) <= 0.6 && Math.min(...guesses(s, 1000, 20)) <= 0.2); near(g.reduce((t, x) => t + x, 0) / 1000, 0.5, 0.01); }
  // Four points: a half-plane found by trying many directions exists exactly where halfPlane() finds one, and never for all labelings.
  const r = dice(5); for (let k = 0; k < 40; k++) { const ps = Array.from({ length: 4 }, () => /** @type {[number, number]} */ ([Math.round(r() * 20 - 10) / 4, Math.round(r() * 20 - 10) / 4])); if (new Set(ps.map(String)).size < 4) continue; let n = 0;
    for (let b = 0; b < 16; b++) { const on = ps.map((_, i) => Boolean((b >> i) & 1)); let open = false; for (let t = 0; t < 1440 && !open; t++) { const c = Math.cos((t + 0.37) * Math.PI / 720), s = Math.sin((t + 0.37) * Math.PI / 720), v = ps.map((p) => c * p[0] + s * p[1]); open = Math.min(...v.filter((_, i) => on[i])) > Math.max(...v.filter((_, i) => !on[i])); } const h = halfPlane(ps, on); if (open) n++; assert.equal(Boolean(h), open); if (h) ps.forEach((p, i) => assert.equal(h.n[0] * p[0] + h.n[1] * p[1] > h.t, on[i])); }
    assert.ok(n < 16); assert.equal(labelings(ps, halfPlane), n); }
  assert.equal(labelings([[-2, 0], [2, 0], [0, 2], [0, -2]], boxOf), 16); assert.equal(labelings([[-2, -2], [2, -2], [-2, 2], [2, 2]], boxOf), 10);
  // The numbers of labelings, counted on points in general position.
  for (let m = 1; m <= 7; m++) { const line = Array.from({ length: m }, (_, i) => i), sets = new Set(); for (let a = 0; a <= m; a++) for (let b = a; b <= m; b++) sets.add(line.map((x) => +(x >= a && x < b)).join('')); assert.equal(sets.size, GROWTH.interval.of(m)); assert.equal(GROWTH.ray.of(m), m + 1); const round = line.map((x) => /** @type {[number, number]} */ ([3 * Math.cos((x * 2 * Math.PI) / m + 0.1), 3 * Math.sin((x * 2 * Math.PI) / m + 0.1)])); assert.equal(labelings(round, halfPlane), GROWTH.half.of(m)); }
  assert.equal(GROWTH.half.of(15), 212); assert.ok(GROWTH.half.of(14) / 2 ** 14 > 0.01); assert.equal(GROWTH.half.of(10000), 99990002);
  // Random signs.
  near(complexity('const', 8), 70 * 8 / 2 ** 11); let full = 0, low = 1; for (const s of signRules('all', 8)) { const v = agreement(signRules('step', 8), s).v; if (v > 1 - 1e-9) full++; low = Math.min(low, v); } assert.equal(full, 16); near(low, 0.25); assert.equal(signRules('step', 8).length, 16); near(agreement(signRules('step', 8), [1, -1, 1, -1, 1, -1, 1, -1]).v, 0.25);
  // Bias and variance: least squares on the 15 places, solved here with normal equations for a line.
  const xs = Array.from({ length: 15 }, (_, i) => (i + 0.5) / 15), f = xs.map((x) => Math.sin(2 * Math.PI * x)), mx = 0.5, my = f.reduce((t, y) => t + y, 0) / 15, k = xs.reduce((t, x, i) => t + (x - mx) * (f[i] - my), 0) / xs.reduce((t, x) => t + (x - mx) ** 2, 0); near(errorParts(1).bias, xs.reduce((t, x, i) => t + (f[i] - my - k * (x - mx)) ** 2, 0) / 15); near(errorParts(1).variance, 0.012);
  const sum = (/** @type {number} */ d) => errorParts(d).bias + errorParts(d).variance; for (let d = 0; d < 10; d++) if (d !== 3) assert.ok(sum(d) > sum(3) && !(errorParts(d).bias < errorParts(3).bias - 1e-12 && errorParts(d).variance < errorParts(3).variance));
  for (const [kind, price] of /** @type {[string, (w: number) => number][]} */ ([['square', (w) => w * w], ['abs', Math.abs]])) for (const z of [-2, 0.5, 3]) for (const l of [0, 1, 3]) { const w = shrinkLearning(kind, l, z), v = (/** @type {number} */ x) => (x - z) ** 2 + l * price(x); for (let x = -4; x <= 4; x += 0.05) assert.ok(v(x) >= v(w) - 1e-9); }
});

test('large deviations: tails, rates, the triangle of distributions, a coin with memory, costs, exit times', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), choose = (/** @type {number} */ n, /** @type {number} */ k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - i + 1)) / i; return c; };
  for (const [n, k] of [[10, 7], [20, 14], [30, 18]]) { let s = 0; for (let i = k; i <= n; i++) s += choose(n, i); near(Math.exp(logTail(n, k)), s / 2 ** n, 1e-12); }
  for (const x of [0.6, 0.7, 0.8]) { const I = LAWS.coin.rate(x); for (let n = 10; n <= 300; n += 10) assert.ok(logTail(n, Math.round(x * n)) < -n * I); near(Math.exp(logTail(300, Math.round(300 * x)) + 300 * I) * Math.sqrt(300), x / ((2 * x - 1) * Math.sqrt(2 * Math.PI * x * (1 - x))), x < 0.65 ? 0.35 : 0.03); }
  // Each rate is the largest value of θx − Λ(θ).
  for (const [k, xs] of /** @type {[string, number[]][]} */ ([['normal', [-1, 0.5, 2]], ['coin', [0.1, 0.5, 0.8]], ['wait', [0.3, 1, 4]]])) for (const x of xs) { const law = /** @type {any} */ (LAWS)[k]; let top = -Infinity; for (let t = -8; t < Math.min(8, law.top); t += 0.0005) top = Math.max(top, t * x - law.log(t)); near(top, law.rate(x), 1e-6); }
  near(relativeEntropy([1 / 3, 1 / 3, 1 / 3]), 0); near(relativeEntropy([0.5, 0.5, 0]), Math.log(1.5)); for (const v of [[0.2, 0.3, 0.5], [1, 0, 0]]) shareOf(spotRare(v)).forEach((x, i) => near(x, v[i]));
  let low = 9; for (let a = 0; a <= 1; a += 0.002) for (let c = 0; c <= 1 - a; c += 0.002) if (2 - a + c >= 2.5 - 1e-9) low = Math.min(low, relativeEntropy([a, Math.max(0, 1 - a - c), c])); near(low, 0.1974, 5e-4); near(relativeEntropy([0.1162, 0.2676, 0.6162]), 0.1974, 1e-4);
  // The coin with memory: the logarithm of the mean of e^{θ·heads}, step by step, and exact probabilities of a share of 0.8.
  for (const s of [0.3, 0.5, 0.9]) { for (const t of [-1, 0.7]) { const u = Math.exp(t); let v = [0.5, 0.5 * u], L = 0; for (let i = 1; i < 4000; i++) { v = [v[0] * s + v[1] * (1 - s), (v[0] * (1 - s) + v[1] * s) * u]; const m = v[0] + v[1]; L += Math.log(m); v = v.map((x) => x / m); } near(L / 4000, chainLog(s, t), 1e-3); }
    const n = 1000; let A = [[1, 0].concat(Array(n - 1).fill(0)), [0, 1].concat(Array(n - 1).fill(0))].map((r) => r.map((x) => x / 2)); for (let i = 1; i < n; i++) A = [A[0].map((x, k) => x * s + A[1][k] * (1 - s)), A[0].map((_, k) => (k ? A[0][k - 1] * (1 - s) + A[1][k - 1] * s : 0))]; near(-Math.log(A[0][800] + A[1][800]) / n, sticky(s, 0.8), 0.006); }
  near(sticky(0.5, 0.8), LAWS.coin.rate(0.8), 1e-9); near(sticky(0.8, 1), -Math.log(0.8)); assert.ok(sticky(0.8, 0.8) < 0.05 && sticky(0.7, 0.8) > 0.05 && sticky(0.3, 0.8) > 2 * sticky(0.5, 0.8));
  near(pathCost([0, 0.25, 0.5, 0.75, 1]), 0.5); near(pathCost([0, -0.25, -0.5, 0.25, 1]), 2.5);
  // The mean exit time solves (ε/2)u″ − xu′ = −1; its logarithm times ε grows to 1. Paths give the same mean.
  let sum = 0; for (let i = 1; i <= 400; i++) { const p = wander(1, i); sum += p[p.length - 1][0]; } near(sum / 400, exitTime(1), 0.3); let last = 0; for (const e of [0.5, 0.2, 0.1, 0.05, 0.03]) { const v = e * Math.log(exitTime(e)); assert.ok(v > last && v < 1); last = v; } assert.ok(exitTime(0.1) > 1000 && exitTime(0.2) > 60);
});

test('high-dimensional geometry: volumes, belts, slices, projections, spreads and sets that grow', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  near(ballVolume(2, 0.5), Math.PI / 4); near(ballVolume(3, 1), (4 * Math.PI) / 3); near(ballVolume(9, 0.5), 0.00644, 1e-5); assert.ok(ballVolume(8, 0.5) > 0.01);
  near(insideOf('ball', 20, 0.5 ** (1 / 20)), 0.5); near(insideOf('normal', 2, 1), 1 - Math.exp(-1), 1e-4); near(insideOf('normal', 1, 1), 2 * normalBelowHighdim(1) - 1, 1e-3); assert.ok(insideOf('normal', 200, 0.9) < 0.03 && insideOf('normal', 100, 0.9) > 0.03 && insideOf('normal', 200, 1.1) > 0.97);
  for (const n of [3, 10, 30, 100, 300, 1000]) for (let t = 0.02; t <= 1; t += 0.02) assert.ok(1 - beltShare(n, t) <= 2 * Math.exp((-n * t * t) / 2) + 1e-9, `${n} ${t}`);
  for (const t of [0.1, 0.5, 0.9]) near(beltShare(3, t), t, 1e-5); assert.ok(beltShare(1000, 0.1) > 0.99 && beltShare(300, 0.1) < 0.99);
  // A slice contains the unit disc, and for n = 3 its quotient of radii lies between 1/cos 30° and √3.
  for (let s = 1; s <= 60; s++) { const p = cubeSlice(3, s), q = Math.max(...p) / Math.min(...p); assert.ok(Math.min(...p) >= 1 - 1e-9 && q > 1 / Math.cos(Math.PI / 6) - 1e-3 && Math.max(...p) <= Math.sqrt(3) + 1e-9); }
  assert.ok([1, 2, 3, 4, 5].some((s) => { const p = cubeSlice(1000, s); return Math.max(...p) / Math.min(...p) < 1.3; }));
  const v = squash(100, 500, 1); assert.equal(v.length, 4950); assert.ok(Math.min(...v) > 0.8 && Math.max(...v) < 1.2); { const w = squash(100, 10, 3).map((x) => x * x), s = spreadOf(w); near(s.m, 1, 0.05); near(s.s ** 2, 0.2, 0.05); }
  // Exact means: n/2, n/(n + 1); and the spreads √(n/12) and about √(1/15).
  for (const n of [10, 100, 1000]) { const w = samples(n, 1); near(spreadOf(w.sum).m, rules.sum.at(n), 4 * Math.sqrt(n / 12000)); near(spreadOf(w.sum).s, Math.sqrt(n / 12), 0.1 * Math.sqrt(n / 12)); near(spreadOf(w.length).s, Math.sqrt(1 / 15), 0.03); near(spreadOf(w.max).m, rules.max.at(n), 0.01); }
  for (const s of Object.values(growing)) { near(s.of(0), 0.5, 1e-6); for (let t = 0.05; t <= 2; t += 0.05) assert.ok(s.of(t) >= growing.half.of(t) - 1e-9 && s.of(t) >= 1 - Math.exp((-t * t) / 2) / 2 - 1e-9); }
  for (const n of [100, 1000]) near(spreadOf(distances(n, 2)).m, Math.sqrt(n / 6), 0.06 * Math.sqrt(n / 6)); assert.ok([1, 2, 3].every((s) => Math.max(...distances(100, s)) < 6));
});

test('stochastic processes: decided events, rules to stop, walls, trends, urns, martingales of Brownian motion', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), all = Array.from({ length: 256 }, (_, m) => Array.from({ length: 8 }, (_, i) => !!(m & (1 << i))));
  // 2, 4, 16 and 256 events are decided at the times 0 to 3, and none with three outcomes at time 2.
  for (const [n, c] of [[0, 2], [1, 4], [2, 16], [3, 256]]) assert.equal(all.filter((A) => decidedAt(A) <= n).length, c); assert.ok(all.every((A) => decidedAt(A) > 2 || A.filter(Boolean).length % 2 === 0)); assert.equal(all.filter((A) => chancesOf(A, 2).every((c) => c === 0.5)).length, 16);
  // Each rule against all 2^n walks.
  for (const n of [1, 5, 10]) for (const rule of ['end', 'first', 'top']) { const seen = new Map(); for (let m = 0; m < 2 ** n; m++) { let S = 0, top = 0, end = NaN; for (let i = 0; i < n; i++) { S += m & (1 << i) ? 1 : -1; top = Math.max(top, S); if (S === 1 && Number.isNaN(end)) end = 1; } const v = rule === 'end' ? S : rule === 'top' ? top : Number.isNaN(end) ? S : end; seen.set(v, (seen.get(v) ?? 0) + 1 / 2 ** n); } const d = stopped(rule, n); assert.equal(d.size, seen.size); for (const [k, p] of seen) near(d.get(k) ?? 0, p); }
  for (let n = 1; n <= 40; n++) { near(meanOf(stopped('first', n)), 0); near(meanOf(stopped('end', n)), 0); assert.ok(meanOf(stopped('top', n)) > 0); } assert.ok(winChance(stopped('first', 40)) > 0.85 && meanOf(stopped('top', 24)) > 3);
  for (const [a, b] of [[-6, 2], [-2, 6], [-4, 4]]) { let up = 0, time = 0; for (let s = 1; s <= 4000; s++) { const w = untilWall(a, b, s), e = w[w.length - 1]; assert.ok(e === a || e === b); up += +(e === b); time += w.length - 1; } near(up / 4000, -a / (b - a), 0.03); near(time / 4000 / (-a * b), 1, 0.06); }
  // The rest X − A is fair: over both next steps its mean does not change.
  for (const k of ['square', 'abs', 'tilt']) for (const s of [[], [1], [1, -1], [1, 1, -1, 1]]) { const p = k === 'tilt' ? 0.7 : 0.5, m = (/** @type {number[]} */ q) => { const { X, A } = trendAndRest(k, q); return X[q.length] - A[q.length]; }; near(p * m([...s, 1]) + (1 - p) * m([...s, -1]), m(s)); }
  { const ends = Array.from({ length: 4000 }, (_, i) => gamePath('urn', 9, i + 1)[9] * 11); for (let k = 1; k <= 10; k++) near(ends.filter((x) => Math.abs(x - k) < 1e-6).length / 4000, 0.1, 0.02); assert.ok([1, 2, 3].some((s) => Array.from({ length: 8 }, (_, i) => gamePath('double', 20, 100 * s + i)).every((p) => p[20] === 0))); }
  { const W = Array.from({ length: 4000 }, (_, i) => brownPath(i + 1)); near(W.reduce((s, w) => s + w[100] ** 2, 0) / 4000, 2, 0.12); near(W.filter((w) => made.square.at(2, w[100]) > 0).length / 4000, made.square.up(), 0.03); near(W.filter((w) => made.exp.at(2, w[100], 1) > 1).length / 4000, made.exp.up(2, 1), 0.03); near(W.reduce((s, w) => s + made.exp.at(2, w[100], 0.5), 0) / 4000, 1, 0.05); }
});

test('Hecke operators: coefficients, sublattices, points, chains and eigenvectors', () => {
  const close = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} ${b}`);
  // τ(n) from the product of (1 − qⁿ)²⁴, and E₄³ from its two eigenforms.
  { let P = [1, ...Array(48).fill(0)]; for (let n = 1; n <= 48; n++) for (let e = 0; e < 24; e++) for (let i = 48; i >= n; i--) P[i] -= P[i - n]; assert.deepEqual(TAUS, [0, ...P.slice(0, 10)]); for (const [p, t] of RAMANUJAN) assert.equal(P[p - 1], t); }
  QSERIES.cube.a.forEach((a, n) => { if (n) close(a, (65520 * powerSum(11, n)) / 691 + (432000 * TAUS[n]) / 691); });
  // Eigenforms: cₙ = a_p aₙ / a₁ for E₄ and Δ, not for E₄³.
  for (const f of ['eis', 'delta', 'cube']) { const { k, a } = QSERIES[f]; let bad = 0; for (const p of [2, 3, 5]) for (let n = 1; p * n <= 10; n++) bad += +(Math.abs((hecke(a, k, p, n) ?? 0) * a[1] - a[p] * a[n]) > 1e-9 * Math.abs(a[p] * a[n])); assert.equal(bad > 0, f === 'cube'); assert.equal(hecke(a, k, 2, 6), null); assert.equal(hecke(a, k, 3, 0), (1 + 3 ** (k - 1)) * a[0]); }
  assert.equal(defect(0), 0); assert.equal(defect(1), 0); for (const t of [-1, 0.25, 0.5, 2]) close(defect(t), -t * (1 - t) * 2073 * 176896);
  // T_m T_n against the sum over the common divisors, for any list.
  { const a = Array.from({ length: 72 }, (_, i) => (i * i * 7 + 3) % 11); for (const k of [2, 4]) { assert.deepEqual(heckeList(heckeList(a, k, 2), k, 3), heckeList(a, k, 6)); assert.deepEqual(heckeList(heckeList(a, k, 4), k, 6), heckeList(heckeList(a, k, 6), k, 4)); const two = heckeList(heckeList(a, k, 2), k, 2), four = heckeList(a, k, 4); two.forEach((x, i) => assert.equal(x, four[i] + 2 ** (k - 1) * a[i])); } }
  // Each point outside pΛ lies in one sublattice, and the p + 1 sublattices have the index p.
  for (const p of [2, 3, 5]) for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) assert.equal(sublattices(p, [x, y]).length, x % p || y % p ? 1 : p + 1);
  // The points of T_p, moved into the fundamental domain, do not depend on the choice of τ in its orbit.
  for (const p of [2, 3]) for (let i = -4; i <= 4; i++) for (let j = 2; j <= 6; j++) { const z = /** @type {[number, number]} */ ([i / 4, j / 4]), key = (/** @type {[number, number]} */ w) => distinct(heckePoints(p, w).map(toDomain)).map(([x, y]) => `${x.toFixed(6)} ${y.toFixed(6)}`.replace('-0.000000', '0.000000').replace('-0.500000', '0.500000')).sort().join(); for (const g of ['shift', 'turn']) assert.equal(key(MOVES[g](z)), key(z)); }
  { let one = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const n = chainCount(i, j); assert.ok(n === 1 || n === 3); one += +(n === 1); } assert.equal(one, 6); const B = stepDown([[0, 1], [1, 0]], 1); assert.ok(holdsPoint(B, [1, 1]) && !holdsPoint(B, [1, 0])); }
  assert.deepEqual(twelve(2, [1, -1]), [2049, -2049]); assert.deepEqual(twelve(3, [0, 1]), [0, 252]);
  assert.deepEqual([4, 6, 8, 9, 10, 12, 15, 16].map((n) => built([-2, -1, 1], n)), [2, 2, 0, -2, -2, -2, -1, -4]);
  { const a = skew(45, [1, 1]), b = skew(45, [1, 0]); close(a[0], -1); close(a[1], -1); assert.deepEqual(b.map((x) => x || 0), [2, 0]); }
  RAMANUJAN.forEach(([p, t], i) => { close(barHeight(i, 1), t / p ** 5.5); close(barHeight(i, 2), (t * t - p ** 11) / p ** 11); });
});

test('Dynamical systems: flows, cycles, maps, areas, words and shares', () => {
  const close = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), end = (/** @type {any} */ f, /** @type {number[]} */ z, /** @type {number} */ t, h = 0.01) => /** @type {number[]} */ (flowOrbit(f, z, t, h).at(-1));
  // A pendulum keeps its energy; the closed formulas agree with numerical solutions.
  close(energy(end((/** @type {number[]} */ [x, y]) => [y, -Math.sin(x)], [-1, 2.5], 8)), energy([-1, 2.5]));
  for (const [a, c, r] of [[0.5, -1, 0.3], [-0.25, 1, 0.4], [0, -1, 1], [0.25, 0, 0.3], [-0.5, 1, 0.5]]) close(radius(a, c, r, 1), end((/** @type {number[]} */ [s]) => [a * s + c * s ** 3], [r], 1, 0.001)[0], 1e-6);
  assert.equal(radius(0.5, 1, 1, 5), Infinity);
  // The flow of a matrix has the right determinant and trace: areas grow by exp(Tt), and the eigenvalues solve the equation.
  for (const [T, D] of [[1, 2], [-3, 2], [2, 1], [0, 1], [0, -1], [-1, 0], [0, 0]]) { const e = 1e-5, p = linearFlow(T, D, [1, 0], e), q = linearFlow(T, D, [0, 1], e), A = [(p[0] - 1) / e, q[0] / e, p[1] / e, (q[1] - 1) / e]; close(A[0] + A[3], T, 1e-3); close(A[0] * A[3] - A[1] * A[2], D, 1e-3); }
  assert.deepEqual([[1, -1], [0, 1], [-1, 1], [3, 1], [-2, 1], [1, 0]].map(([T, D]) => linearKind(T, D)), ['saddle', 'centre', 'stable spiral', 'unstable node', 'stable node', 'degenerate']);
  close(loopOf(1).period, 6.6633, 1e-3); close(loopOf(3).period, 8.8591, 1e-3); { const { loop, period } = loopOf(2), z = end(vdp(2), loop[0], period, period / 1000); close(z[0], loop[0][0], 1e-3); close(z[1], loop[0][1], 1e-3); }
  // The logistic map.
  for (const r of [0.5, 1.5, 2.5, 2.9]) for (const s of [0.05, 0.35, 0.9]) { let x = s; const f = logistic(r); for (let i = 0; i < 3000; i++) x = f(x); close(x, mapLimit(r, s) ?? NaN); } assert.equal(mapLimit(3.4, 0.2), null); assert.equal(mapLimit(4, 0.5), 0); assert.equal(mapLimit(2.5, 1), 0); assert.deepEqual([[2.5, 0.2], [2.5, 0.8], [2.5, 0.4], [2.5, 0.25], [2.1, 0.2], [2.8, 0.2]].map(([r, s]) => hitsFixedPoint(r, s)), [true, true, true, false, false, false]);
  for (const r of [3.1, 3.4, 3.6]) { const { p, q, m } = pair(r), f = logistic(r); close(f(p), q); close(f(q), p); close(r * (1 - 2 * p) * r * (1 - 2 * q), m); } close(pair(1 + Math.sqrt(6)).m, -1); close(exponent(4), Math.log(2), 0.02); for (let r = 32; r <= 40; r++) assert.equal(exponent(r / 10) > 0, r > 35); for (let k = 3; k < 11; k++) assert.ok(flowGap(4, k, 45) > 0); assert.ok(flowGap(4, 3, 45) < 12); assert.equal(flowGap(3.5, 3, 45), 0);
  assert.ok(restStable('fold', 1, 1) && !restStable('fold', -1, 1) && !restStable('cross', 0, 0) && restStable('fork', 0, 0) && !restStable('fork', 0, 1));
  // Liouville: the area of the image is π/4 · exp(−ct).
  const area = (/** @type {[number, number][]} */ Z) => Math.abs(Z.reduce((s, z, i) => { const w = Z[(i + 1) % Z.length]; return s + z[0] * w[1] - w[0] * z[1]; }, 0)) / 2; for (const [c, t] of [[0, 3], [0, 10], [0.3, 4]]) close(area(blob(c, t, 1200)), (Math.PI / 4) * Math.exp(-c * t), 1e-3);
  close(back(0.05, 0.4), radius(0.05, -0.05, 0.4, 2 * Math.PI)); close((back(0.05, 1.0001) - back(0.05, 0.9999)) / 0.0002, Math.exp(-0.2 * Math.PI), 1e-4);
  // Words: the shift of the word is the double of the number.
  for (let k = 0; k < 64; k++) { const w = [...k.toString(2).padStart(6, '0')].map(Number), o = binaryWord(w); let x = k, d = 0; do { x = (2 * x) % 63; d++; } while (x !== k % 63); assert.equal(o.period, d); assert.equal(o.top, k); }
  for (let i = 0; i < 24; i++) { assert.ok(Math.abs(share('golden', i / 24, 200) - 0.25) < 0.00999); for (const n of [50, 100, 200]) assert.ok(share('golden', i / 24, n) > 0); } assert.equal(share('third', 7 / 24, 100), 0); close(FLOW_TURNS.golden ** 2 + FLOW_TURNS.golden, 1);
  { const Z = flowOrbit(lorenz(28), [5, 5, 5], 20, 0.01); assert.ok(sideChanges(Z) >= 5 && Z.every((z) => Math.abs(z[0]) < 22 && z[2] < 50)); const e = end(lorenz(10), [5, 5, 5], 10); close(e[2], 9, 0.05); }
});

test('Harmonic functions: second derivatives, circles, the Poisson kernel, lifts and holes', () => {
  /** @typedef {[number, number]} Z */
  const close = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), h = 1e-3;
  const laplace = (/** @type {(z: Z) => number} */ u, /** @type {Z} */ [x, y]) => (u([x + h, y]) + u([x - h, y]) + u([x, y + h]) + u([x, y - h]) - 4 * u([x, y])) / (h * h);
  for (const t of Object.values(ADDED)) for (const z of /** @type {Z[]} */ ([[0.5, -1], [1, 0.3]])) { close((t.u([z[0] + h, z[1]]) + t.u([z[0] - h, z[1]]) - 2 * t.u(z)) / (h * h), t.xx(z), 1e-4); close(laplace(t.u, z), t.xx(z) + t.yy(z), 1e-4); }
  for (const [k, f] of Object.entries(POTENTIALS)) for (const z of /** @type {Z[]} */ ([[0.8, 0.7], [-0.3, 0.9]])) { close(laplace(f.u, z), k === 'bowl' ? 4 : 0, 1e-3); close((f.u([z[0] + h, z[1]]) - f.u([z[0] - h, z[1]])) / (2 * h), f.grad(z)[0], 1e-4); close((f.u([z[0], z[1] + h]) - f.u([z[0], z[1] - h])) / (2 * h), f.grad(z)[1], 1e-4); }
  // The mean value is the value at the centre if no missing point lies in the disk, and v closes up then.
  for (const k of ['saddle', 'log', 'two']) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const r of [0.75, 1.25, 1.75]) { const c = /** @type {Z} */ ([i / 2, j / 2]), n = caught(k, c, r), turn = onceRound(k, c, r) / (2 * Math.PI); close(turn, Math.round(turn), 1e-4); if (!n) { close(circleMean(POTENTIALS[k].u, c, r), POTENTIALS[k].u(c)); close(turn, 0, 1e-4); } if (k === 'log') close(turn, n, 1e-4); if (k === 'two' && n === 2) close(turn, 0, 1e-4); }
  close(circleMean(POTENTIALS.bowl.u, [1, 0.5], 1.25) - 1.25, 1.25 ** 2); close(laplace(hill, [0.2, 0.3]), 0, 1e-3);
  // The kernel has the mean value 1; the closed formula for an arc is its integral.
  for (const z of /** @type {Z[]} */ ([[0, 0], [0.5, 0.5], [-0.75, 0], [0, -0.75]])) { let all = 0; for (let i = 0; i < 2000; i++) all += poissonKernel(z, (2 * Math.PI * i) / 2000) / 2000; close(all, 1); for (const b of [0.5, Math.PI / 2, 2.6]) { const n = 4000; let s = 0; for (let i = 0; i < n; i++) s += poissonKernel(z, -b + (2 * b * (i + 0.5)) / n); close((s * 2 * b) / n / (2 * Math.PI), warm(z, b), 1e-5); } }
  { let v = [...BOARD]; for (let n = 0; n < 100; n++) for (const i of INNER) { const w = liftCell(v, i); assert.ok(w[i] >= v[i] - 1e-12); v = w; } close(v[12], 2); for (const i of INNER) close(v[i], (v[i - 1] + v[i + 1] + v[i - 5] + v[i + 5]) / 4); assert.equal(liftCell(liftCell(liftCell(BOARD, 7), 12), 17)[17], 0.125); }
  close(laplace((z) => potentialBetween('plane', 0.01, Math.hypot(...z)), [0.4, 0.3]), 0, 1e-3); close(potentialBetween('space', 0.1, 0.5), 1 / 9); close(potentialBetween('plane', 0.1, 1), 0);
});

test('Derived categories: pieces, cones, Tor, cuts and line bundles', () => {
  const sum = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0), alt = (/** @type {number[]} */ v) => sum(v.map((x, i) => (i % 2 ? -x : x)));
  for (const on of [[], [-1], [0, 1], [-1, 0, 1]]) assert.deepEqual(pieceCohomology(1, on), pieceCohomology(1, []));
  assert.deepEqual(pieceCohomology(3, [1]), [{ rank: 0, torsion: [] }, { rank: 0, torsion: [] }, { rank: 0, torsion: [2] }, { rank: 0, torsion: [3] }]);
  assert.deepEqual(pieceCohomology(0, [0]).map((h) => h.rank), [0, 1, 1, 0]);
  // The long exact sequence: X and Y have the same alternating sum, so the cone has 0.
  for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) { const h = coneDims(a, b); assert.equal(alt(h), 0); assert.equal(h.every((x) => !x), a === 2 && b === 2); assert.ok(!(h[1] && !h[0] && !h[2])); }
  for (let n = 1; n < 9; n++) for (let m = 2; m < 9; m++) { const t = timesModulo(n, m); assert.equal(t.kernel.length, commonFactor(n, m)); assert.equal(m / t.image.length, commonFactor(n, m)); }
  // The two parts of a complex: exact in total, and each has its share of the cohomology.
  for (let n = -2; n < 2; n++) for (let k = 0; k < 32; k++) { const h = [0, 1, 2, 3, 4].map((i) => (k >> i) & 1), t = cutComplex(h, n), low = h.map((x, i) => (i - 2 <= n ? x : 0)); assert.equal(alt(t.whole), alt(h)); assert.equal(alt(t.low), alt(low)); assert.equal(alt(t.high), alt(h) - alt(low)); assert.equal(sum(t.whole) - sum(t.low) - sum(t.high), 2); t.whole.forEach((x, i) => assert.ok(t.low[i] + t.high[i] <= x)); }
  for (let d = -6; d < 7; d++) { const [p, q] = lineCohomology(d); assert.equal(p - q, d + 1); assert.equal(p * q, 0); assert.equal(q, lineCohomology(-d - 2)[0]); }
});

test('Grothendieck topologies: sieves, roots of unity, gluing, images', () => {
  const all = new Map(Array.from({ length: 256 }, (_, k) => sieveOf([0, 1, 2, 3, 4, 5, 6, 7].filter((i) => (k >> i) & 1))).map((s) => [s.join(), s])), S = [...all.values()];
  assert.equal(S.length, 20); // the down-closed families of subsets of a set with three elements
  for (const s of S) {
    for (const w of s) for (let v = 0; v < 8; v++) if (openInside(v, w)) assert.ok(s.includes(v));
    if (unionOf(s) === 7) for (let v = 0; v < 8; v++) assert.equal(unionOf(pullSieve(s, v)), v);
    const c = coveredOpens(s); assert.deepEqual(coveredOpens(c), c); assert.equal(c.length, 2 ** [1, 2, 4].filter((b) => unionOf(s) & b).length);
  }
  // Count the solutions in the prime field directly, and compare with gcd(n, q − 1) in the larger ones.
  for (const p of [2, 3, 5, 7]) for (let n = 2; n < 9; n++) { let k = 0; for (let x = 1; x < p; x++) if (Array.from({ length: n }).reduce((/** @type {number} */ a) => (a * x) % p, 1) === 1) k++; assert.equal(rationalRoots(p, n, 1).length, k); const { m, k: r } = unityRoots(p, n); assert.equal(m * r, n); for (let d = 1; d < 7; d++) { let a = n, b = p ** d - 1; while (b) [a, b] = [b, a % b]; assert.equal(rationalRoots(p, n, d).length, a); } }
  assert.deepEqual(glueSections({ 1: 0, 2: 1 }, { 2: 1, 3: 0 }, 'all').whole, { 1: 0, 2: 1, 3: 0 }); assert.deepEqual(glueSections({ 1: 0 }, { 2: 1 }, 'const'), { match: true, whole: null }); assert.equal(glueSections({ 1: 0, 2: 1 }, { 2: 0 }, 'all').match, false);
  for (let k = 0; k < 81; k++) { const t = pushForward([0, 1, 2, 3].map((i) => Math.floor(k / 3 ** i) % 3)); assert.equal(t.left, t.right); assert.equal(t.direct.reduce((a, b) => a * b, 1), 12); }
});

test('characteristic classes: signs, Pascal mod 2, turns, curvature, signature, localisation', () => {
  const pm = [1, -1], all = pm.flatMap((a) => pm.flatMap((b) => pm.map((c) => [a, b, c])));
  for (const t of all) for (const f of all) assert.equal(jointSigns(f, t).reduce((a, b) => a * b, 1), t[0] * t[1] * t[2]);
  let row = [1]; for (let k = 1; k < 9; k++) { row = [1, ...row.slice(1).map((x, i) => x + row[i]), 1]; for (let n = 1; n < 8; n++) assert.deepEqual(whitneyClasses(k, n), row.map((x, i) => (x % 2 && i > 0 && i <= n ? i : 0)).filter(Boolean)); }
  for (const k of [[1, 1], [1, -1], [-1, -1], [0, 1], [0, 0]]) assert.equal(fieldTurns((t) => planeField([[-1, 0.5], [2, -1]], k)([9 * Math.cos(t), 9 * Math.sin(t)])), k[0] + k[1]);
  for (let s = -3; s < 7; s++) for (let t = 0; t < 5; t++) for (const kind of ['sphere', 'torus']) assert.ok(Math.abs(bandCurvature(surfaceProfile(kind, s / 10, t / 10), kind === 'torus').reduce((a, b) => a + b, 0) - (kind === 'torus' ? 0 : 2)) < 1e-9);
  for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (let c = -2; c < 3; c++) { const r = Math.sqrt((a - c) ** 2 + 4 * b * b), e = [(a + c + r) / 2, (a + c - r) / 2]; assert.equal(formSignature(a, b, c), e.some((x) => Math.abs(x) < 1e-9) ? null : Math.sign(e[0]) + Math.sign(e[1])); }
  for (const t of [[-1, 1, 2], [4, -3, 0], [1, 2, 3]]) [0, 0, 1, t[0] + t[1] + t[2]].forEach((want, m) => assert.ok(Math.abs(fixedParts(t, m).reduce((a, b) => a + b, 0) - want) < 1e-9));
});

test('class field theory: paths, forms, the tower, the Artin map, ray classes, subgroups, conductors', () => {
  const primes = Array.from({ length: 200 }, (_, i) => i + 2).filter((p) => { for (let q = 2; q * q <= p; q++) if (p % q === 0) return false; return true; }), has = (/** @type {number} */ d, /** @type {number} */ p) => Array.from({ length: p }, (_, x) => (((x * x - d) % p) + p) % p).filter((r) => r === 0).length;
  for (const n of [5, 7, 8, 11, 12]) for (const p of primes) if (n % p) { let f = 1; for (let x = p % n; x !== 1; x = (x * p) % n) f++; const c = unitPaths(n, p); assert.ok(c.every((v) => v.length === f)); assert.equal(c.length * f, unitsModulo(n).length); }
  // Class numbers by Dirichlet's formula: h = −(w / 2d) Σ χ(k) k with the Kronecker symbol χ.
  const chi = (/** @type {number} */ d, /** @type {number} */ k) => { let s = 1; for (let p = 2; k > 1; p++) while (k % p === 0) { k /= p; s *= p === 2 ? (d % 2 ? (((-d % 8) + 8) % 8 === 1 ? 1 : -1) : 0) : (d % p ? (has(-d, p) ? 1 : -1) : 0); } return s; };
  for (const d of [3, 4, 7, 8, 11, 15, 19, 20, 23, 24, 31, 35, 39, 40, 43, 47]) { const w = d === 3 ? 6 : d === 4 ? 4 : 2; let s = 0; for (let k = 1; k < d; k++) s += chi(d, k) * k; assert.equal(reducedForms(d).length, (-w * s) / (2 * d)); assert.ok(mirrorLattice(reducedForms(d)[0])); if (primes.includes(d)) assert.equal(reducedForms(d).filter(mirrorLattice).length, 1); }
  for (const p of primes) if (p !== 2 && p !== 5) { const T = classTower(p), i = has(-1, p) > 0, r = has(5, p) > 0, k = has(-5, p) > 0; assert.equal(T.k, k ? 2 : 1); assert.equal(T.h, i && r ? 4 : 2); if (k) assert.equal(T.good, square5(p) !== null); [i, r, k].forEach((v, j) => assert.equal(quadraticPlus['irk'[j]].includes(p % 20), v)); }
  assert.deepEqual([classTower(2).h, classTower(5).h], [1, 2]);
  for (const [m, g, h] of [[[2, 1], [1, 0], 1], [[3, 0], [1, 1], 2], [[3, 2], [1, 1], 3], [[5, 0], [1, 1], 4]]) { const seen = new Set(); for (let a = -5; a < 6; a++) for (let b = -5; b < 6; b++) { const c = rayClass([a, b], m, g), e = rayClass([a - b, a + b], m, g); if (c < 0) continue; seen.add(c); if (h > 1) assert.equal(e, (c + 1) % h); } assert.equal(seen.size, h); }
  assert.deepEqual(unitSubgroup(12, [5, 7]), [1, 5, 7, 11]); assert.deepEqual(unitSubgroup(7, [2]), [1, 2, 4]);
  // |disc| of the n-th cyclotomic field is n^φ(n) / Π p^(φ(n)/(p − 1)); for n = 2m with m odd it is that of m.
  for (let n = 3; n < 17; n++) { const m = n % 4 === 2 ? n / 2 : n, f = unitsModulo(m).length, want = primeExponents(Array(f).fill(m)).map(([p, e]) => [p, e - f / (p - 1)]).filter(([, e]) => e); assert.deepEqual(primeExponents(characterConductors(n, false)), want); assert.equal(characterConductors(n, true).length * 2, f); }
  assert.deepEqual(characterConductors(7, true), [1, 7, 7]);
});

test('random matrices: eigenvalues, the semicircleEigen, noise, the largest eigenvalue, chains, sums, gaps, zeros', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), row = (/** @type {number[][]} */ m) => m.map((r) => Float64Array.from(r)), add = (/** @type {(x: number) => number} */ f, /** @type {number} */ a, /** @type {number} */ b, n = 20000) => { let s = 0; for (let i = 0; i < n; i++) s += f(a + ((i + 0.5) * (b - a)) / n); return (s * (b - a)) / n; };
  // The path matrix has the eigenvalues 2 cos(kπ/(n + 1)); a matrix of ones n and 0; and traces for random ones.
  for (const n of [1, 2, 7, 30]) eigen(row(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(Math.abs(i - j) === 1))))).forEach((x, i) => near(x, 2 * Math.cos(((n - i) * Math.PI) / (n + 1)), 1e-10)); eigen(row(Array.from({ length: 9 }, () => Array(9).fill(1)))).forEach((x, i) => near(x, i === 8 ? 9 : 0, 1e-10));
  for (const N of [2, 5, 50]) near(wigner('sign', N, 7).reduce((s, x) => s + x * x, 0), N, 1e-9); for (let k = 0; k < 4; k++) near(add((x) => x ** (2 * k) * semicircleEigen(x), -2, 2), [1, 1, 2, 5][k], 1e-4); near(add(semicircleEigen, -2, 0.7), halfBelow(0.7), 1e-4); for (const k of ['normal', 'sign', 'flat']) assert.ok(semicircleError(wigner(k, 150, 2)) < 0.03);
  for (const c of [0.1, 0.25, 1, 2]) near(add((x) => pastur(c, x), 1e-9, 7, 400000), Math.min(1, 1 / c), c === 1 ? 5e-3 : 1e-4); { const v = noiseCovariance(240, 1); near(v.reduce((s, x) => s + x, 0) / 60, 1, 0.03); assert.ok(v[59] < 2.4 && v[59] > 1.9); assert.equal(noiseCovariance(30, 2).filter((x) => x === 0).length, 30); }
  // The means and variances of the laws of Tracy and Widom, from the tables of M. Prähofer and H. Spohn.
  for (const [k, m, v] of /** @type {[string, number, number][]} */ ([['complex', -1.77108, 0.81319], ['real', -1.20653, 1.60778]])) { const L = /** @type {any} */ (LARGEST)[k]; let a = 0, b = 0; for (let s = -6; s < 6; s += 0.01) { const p = L.below(s + 0.01) - L.below(s); a += p * (s + 0.005); b += p * (s + 0.005) ** 2; } near(a, m, 1e-3); near(b - a * a, v, 2e-3); } near(LARGEST.complex.below(0), 0.96937, 1e-4); near(LARGEST.real.below(0), 0.83191, 1e-4);
  assert.equal(longest([3, 1, 4, 2, 5]), 3); assert.equal(longest([4, 3, 2, 1]), 1); for (let s = 1; s <= 40; s++) { const v = shuffle(14, s); assert.deepEqual([...v].sort((a, b) => a - b), Array.from({ length: 14 }, (_, i) => i + 1)); assert.ok(Math.max(longest(v), longest([...v].reverse())) >= 4 && longest(v) <= 9); }
  for (const N of [2, 10, 80]) for (const k of ['mixed', 'turned']) { const v = added(k, N, 1); near(v.reduce((s, x) => s + x, 0), 0, 1e-9); assert.ok(v.every((x) => Math.abs(x) < 2 + 1e-9)); } near(added('turned', 80, 1).reduce((s, x) => s + x ** 4, 0) / 80, 6, 0.3);
  for (const b of [0, 1, 2]) { const G = /** @type {any} */ (gapLaws)[b]; near(add(G.density, 0, 30), 1, 1e-6); near(add((x) => x * G.density(x), 0, 40), 1, 1e-6); near(add(G.density, 0, 0.6), G.below(0.6), 1e-6); }
  for (let s = 1; s <= 30; s++) for (const k of ['normal', 'sign', 'flat']) assert.ok(Math.max(...gapsOf(k, s)) < 4.5);
  assert.equal(ZEROS.length, 240); near(ZEROS[0], 14.135, 1e-3); near(ZEROS[99], 236.524, 1e-3); near(ZEROS[199], 396.382, 1e-3); pointLines.zeta().forEach((x, i) => near(x, i + 0.5, 0.7)); for (const k of ['matrix', 'free']) { const v = pointLines[k](); near((v[v.length - 1] - v[0]) / (v.length - 1), 1, 0.05); }
});

test('mathematical biology: chances to win, family trees, predators and prey, games, mutation', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  near(winMoran(2, 1, 3), 4 / 7); near(winMoran(1, 3, 20), 0.15); for (const r of [0.9, 1.1, 2]) for (let k = 1; k < 20; k++) near(winMoran(r, k, 20), (r * winMoran(r, k + 1, 20) + winMoran(r, k - 1, 20)) / (1 + r), 1e-12);
  winExact(20, 0).forEach((u, k) => near(u, k / 20, 1e-10)); { const u = winExact(2, 1), p = 2 / 3; near(u[1], (p * p) / (1 - 2 * p * (1 - p)), 1e-12); } for (const N of [10, 20, 40, 80]) for (const s of [-0.1, 0.05, 0.2]) winExact(N, s).forEach((u, k) => near(u, winLimit(N * s, k / N), 0.05)); near(winLimit(Math.log(3), 0.5), 0.75, 1e-12);
  for (let s = 1; s <= 40; s++) { const w = geneDrift(20, 10, s); assert.equal(w.length, 101); w.forEach((x, i) => assert.ok(x >= 0 && x <= 20 && (!i || ![0, 20].includes(w[i - 1]) || x === w[i - 1]))); } assert.ok(geneDrift(10, 0, 3).every((x) => x === 0));
  for (const n of [2, 5, 20]) { let h = 0, l = 0; for (let s = 1; s <= 4000; s++) { const f = family(n, s); h += f.height / 4000; l += f.last / 4000; } near(h, 2 * (1 - 1 / n), 0.07); near(l, 1, 0.07); } for (let n = 2; n <= 20; n++) for (let s = 1; s <= 40; s++) assert.ok(family(n, s).height < 6.1);
  const H = (/** @type {number[]} */ [x, y]) => x - Math.log(x) + y - Math.log(y); for (const z of /** @type {[number, number][]} */ ([[0.2, 0.2], [3, 3], [0.5, 1.5], [3, 0.2]])) { const P = hunt(0, z, 20, true), w = P.path; w.forEach((q) => near(H(q), H(z), 1e-6)); assert.ok(P.time < 9 && Math.hypot(w[w.length - 1][0] - z[0], w[w.length - 1][1] - z[1]) < 0.1); } near(hunt(0, [1.01, 1], 20, true).time, 2 * Math.PI, 0.03); { const w = hunt(0.3, [2, 2], 200).path; near(w[w.length - 1][0], 1, 1e-6); near(w[w.length - 1][1], 0.7, 1e-6); }
  const prod = (/** @type {number[]} */ p) => p[0] * p[1] * p[2]; for (const q of play(1, [0.5, 0.3, 0.2], 100)) { near(prod(q), 0.03, 1e-5); near(q[0] + q[1] + q[2], 1, 1e-9); } play(2, [0.5, 0.3, 0.2], 200).slice(-1)[0].forEach((x) => near(x, 1 / 3, 1e-4)); assert.ok(Math.min(...play(0.5, [0.5, 0.3, 0.2], 100).flat()) < 0.001);
  near(nextShare(0.2, 0.2, 0.01), 0.175); near(nextShare(0.1, 0.1, 0.01), 0.1); { let q = 0.9; for (let i = 0; i < 5000; i++) q = nextShare(q, 0.05, 0.01); near(q, 0.2, 1e-9); }
});

test('kernel methods: Gram matrices, fits, the widest strip, Gaussian processes, random waves', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  assert.equal(gramForm(gramTable([-0.8, 0, 0.8], similar.near), [1, -1, 1]), -1); near(lowestOf(gramTable([-0.8, 0, 0.8], similar.near)), 1 - Math.SQRT2, 1e-9); for (let a = -3; a <= 3; a += 0.5) for (let b = -3; b <= 3; b += 0.7) assert.ok(lowestOf(gramTable([a, b, 0.2], similar.bell)) > -1e-9);
  solveLinear([[1.5, 0.5], [0.5, 1.5]], [1, 0]).forEach((x, i) => near(x, [0.75, -0.25][i])); { const a = fitRidge(0.7, 0.05); assert.ok(a.every(Number.isFinite)); }
  // The widest strip: the conditions of the dual problem, and no other line of a fine grid has a wider one.
  const sign = twoGroups.map((_, i) => (i < 4 ? 1 : -1)), { a, b } = widest(twoGroups.map((p) => twoGroups.map((q) => p[0] * q[0] + p[1] * q[1])), sign, 1e6), w = [0, 1].map((k) => a.reduce((s, x, i) => s + x * sign[i] * twoGroups[i][k], 0)), best = 1 / Math.hypot(...w); near(a.reduce((s, x, i) => s + x * sign[i], 0), 0); twoGroups.forEach((p, i) => { const m = sign[i] * (w[0] * p[0] + w[1] * p[1] + b); assert.ok(m > 1 - 1e-5); if (a[i] > 1e-6) near(m, 1, 1e-5); });
  let top = 0; for (let t = 0; t < 1000; t++) { const u = [Math.cos((t * Math.PI) / 500), Math.sin((t * Math.PI) / 500)], d = twoGroups.map((p) => p[0] * u[0] + p[1] * u[1]); top = Math.max(top, (Math.min(...d.slice(0, 4)) - Math.max(...d.slice(4))) / 2); } near(top, best, 1e-3);
  { const y = ringPoints.map((_, i) => (i < 6 ? 1 : -1)), k = (/** @type {number[]} */ p, /** @type {number[]} */ q) => bump(Math.hypot(p[0] - q[0], p[1] - q[1])), M = widest(ringPoints.map((p) => ringPoints.map((q) => k(p, q))), y, 3), f = (/** @type {number} */ s, /** @type {number} */ t) => M.a.reduce((v, x, i) => v + x * y[i] * k([s, t], ringPoints[i]), M.b); M.a.forEach((x, i) => { const m = y[i] * f(ringPoints[i][0], ringPoints[i][1]); if (x < 1e-6) assert.ok(m > 1 - 1e-4); else if (x < 3 - 1e-6) near(m, 1, 1e-4); else assert.ok(m < 1 + 1e-4); }); for (const c of zeroBorder(f, 3)) for (const [s, t] of c) near(f(s, t), 0, 0.05); }
  { const c = zeroBorder((x, y) => x * x + y * y - 4, 3); assert.equal(c.length, 1); for (const [x, y] of c[0]) near(Math.hypot(x, y), 2, 0.01); }
  { const [m, d] = afterData([[0, 2]], 1, 0.5)(0); near(m, 1.6); near(d * d, 0.2); const f = afterData([[-1, 1], [1, -1]], 1, 0.1); near(f(0)[0], 0); assert.ok(f(3)[1] > f(1)[1]); }
  { const v = frequencies(1000, 1); assert.equal(meanWave(v, 0), 1); for (let d = 0; d <= 5; d += 0.25) near(meanWave(v, d), bump(d), 0.08); }
});

test('graphical models: separation, elimination, messages, the lower bound, Gibbs sampling', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  for (const s in threeShapes) { let t = 0; for (let i = 0; i < 8; i++) t += threeShapes[s].p(i & 1, (i >> 1) & 1, (i >> 2) & 1); near(t, 1); for (const m of [null, 0, 1]) assert.equal(Math.abs(chanceGiven(s, m, 1) - chanceGiven(s, m, 0)) < 1e-9, (m === null) === (s === 'collider')); } near(chanceGiven('fork', null, 1), 0.134 / 0.22);
  // The rule for the three paths is the general test, and the general test agrees with a network with random probabilities.
  const P = [0, 1, 2, 3, 4, 5].map((i) => { const pa = netArrows.filter((e) => e[1] === i).map((e) => e[0]); return { pa, t: Array.from({ length: 2 ** pa.length }, (_, k) => 0.1 + 0.8 * ((0.618 * (7 * i + k + 1)) % 1)) }; }), joint = (/** @type {number} */ s) => P.reduce((v, { pa, t }, i) => { const p = t[pa.reduce((k, j, l) => k + (((s >> j) & 1) << l), 0)]; return v * ((s >> i) & 1 ? p : 1 - p); }, 1);
  for (let z = 0; z < 16; z++) { const Z = [2, 3, 4, 5].filter((_, i) => (z >> i) & 1), sep = separated(netArrows, 6, 0, 1, Z); assert.equal(sep, openPaths(Z).every((o) => !o)); let worst = 0; for (let v = 0; v < 16; v++) { const q = [[0, 0], [0, 0]]; for (let s = 0; s < 64; s++) if (Z.every((i) => ((s >> i) & 1) === ((v >> (i - 2)) & 1))) q[s & 1][(s >> 1) & 1] += joint(s); worst = Math.max(worst, Math.abs(q[0][0] * q[1][1] - q[0][1] * q[1][0])); } assert.equal(worst < 1e-12, sep, `known ${Z}`); }
  assert.equal(equalPairs(Array(16).fill(1)), 24); near(squareChance([0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0], 5, 2), 0.8);
  assert.deepEqual(eliminate(starEdges, [1, 2, 3, 4, 5, 0]).sizes, [2, 2, 2, 2, 2, 1]); assert.equal(eliminate(starEdges, [0]).sizes[0], 6); { const r = eliminate(starEdges, [0]); assert.equal(r.left.length, 10); assert.ok(r.left.every((l) => r.fresh.includes(l)), 'the new lines are found among the lines that are drawn'); } assert.deepEqual(eliminate(ringEdges, [0, 2, 4, 1, 3, 5]).sizes, [3, 3, 3, 3, 2, 1]);
  { const o = exactChances(pathEdges, [3, 1, 1, 1], 6); near(o[1], 19 / 28); near(o[2], 123 / 196); for (let i = 0; i < 81; i++) { const h = [0, 1, 2, 3].map((k) => [1, 3, 1 / 3][Math.floor(i / 3 ** k) % 3]), e = exactChances(pathEdges, h, 6); beliefs(pathEdges, h, 6, 3).forEach((x, j) => near(x, e[j])); } const e = exactChances(loopEdges, [3, 1, 1, 1], 6), b = beliefs(loopEdges, [3, 1, 1, 1], 6, 12); assert.ok(b[0] - e[0] > 0.08); }
  near(lowerBound(0.3), Math.log(0.4)); for (let q = 0; q <= 1; q += 0.05) assert.ok(lowerBound(q) <= Math.log(0.4) + 1e-12); near(roundGap(0.6, 0.8), 0.5 * Math.log(1 / 0.36)); for (let s = 0.2; s < 1.3; s += 0.05) assert.ok(roundGap(s, 0.8) >= roundGap(0.6, 0.8) - 1e-12);
  assert.ok(gibbsRun(0, 500, 3).every((x) => x === 1)); near(gibbsRun(0.2, 40000, 1).reduce((a, b) => a + b, 0) / 40000, 0.5, 0.02);
});

test('spectral theory: residuals, resolvents, series, spectral measures, the index, the count of tones, the box', () => {
  const sum = (/** @type {(x: number) => number} */ f, /** @type {number} */ a, /** @type {number} */ b, n = 4000) => { let s = 0; for (let i = 0; i < n; i++) s += f(a + ((b - a) * (i + 0.5)) / n); return (s * (b - a)) / n; }, close = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-5) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  for (const k of ['x', 'flat']) for (const [a, b] of [[0, 0.25], [0.2, 0.6], [0.3, 0.7], [0.55, 1]]) for (const l of [0, 0.5, 1.2]) close(boxResidual(k, l, a, b) ** 2, sum((x) => (plateauFactor(k, x) - l) ** 2, a, b) / (b - a));
  assert.equal(boxResidual('flat', 0.5, 0.35, 0.6), 0);
  for (let x = -6; x < 7; x++) for (let y = -5; y < 6; y++) { const z = [x / 2, y / 2], d = spectrumDistance('s', z), r = Math.hypot(...z); close(smallestSingular('s', z), d, 1e-7); assert.ok(smallestSingular('n', z) <= r + 1e-9); if (r) close(1 / smallestSingular('n', z), (1 + Math.sqrt(1 + 4 * r * r)) / (2 * r * r), 1e-6); }
  for (const f of Object.values(stringForce)) for (let n = 1; n < 6; n++) close(f.c(n), sum((x) => -(f.u(x + 1e-3) - 2 * f.u(x) + f.u(x - 1e-3)) * 1e6 * Math.SQRT2 * Math.sin(n * Math.PI * x), 0, 1), 2e-3);
  for (const [k, f] of Object.entries(stringForce)) { close(seriesPart(k, 300, 0.3), f.u(0.3), 1e-6); for (const N of [1, 3, 6]) { close(seriesRest(k, N) ** 2, sum((x) => (f.u(x) - seriesPart(k, N, x)) ** 2, 0, 1, 600), 1e-7); assert.ok(seriesRest(k, N) <= Math.sqrt(f.norm) / ((N + 1) * Math.PI) ** 2 + 1e-12); } }
  // The moments of the measure of S + S* are the numbers of closed paths on a ladder.
  for (const [n, want] of [[0, 1], [2, 1], [3, 0], [4, 2], [6, 5]]) { let s = 0; for (let i = 0; i < 2000; i++) { const a = -2 + i / 500; s += spectralShare('h', a, a + 1 / 500) * (a + 1 / 1000) ** n; } close(s, want, 1e-3); }
  assert.equal(spectralShare('b', 0.75, 1.25), 0.5); assert.equal(spectralShare('m', -2, 2), 1);
  // The winding number of z + z² around λ is the number of zeros of z² + z − λ in the unit disk.
  for (let x = -5; x < 6; x++) for (let y = -4; y < 5; y++) { const l = [x / 2, y / 2], a = 1 + 4 * l[0], b = 4 * l[1], m = Math.hypot(a, b), r = [Math.sqrt((m + a) / 2), Math.sign(b || 1) * Math.sqrt((m - a) / 2)], q = [1, -1].map((s) => Math.hypot((-1 + s * r[0]) / 2, (s * r[1]) / 2)); if (q.some((v) => Math.abs(v - 1) < 1e-6)) continue; assert.equal(symbolTurns('l', l), q.filter((v) => v < 1).length); assert.equal(symbolTurns('h', [x / 2, 0.5]), 0); }
  for (let x = -4; x <= 4; x++) assert.equal(symbolTurns('h', [x / 2, 0]), null); assert.equal(symbolTurns('h', [2.5, 0]), 0);
  assert.deepEqual([symbolTurns('z', [0, 0]), symbolTurns('w', [1, 1]), symbolTurns('z', [1, 0]), symbolTurns('z', [1, 1])], [1, -1, null, 0]);
  for (const [a, b] of [[1, 1], [2, 1], [1.5, 1.5]]) for (let r = 1; r < 13; r++) { const n = drumTones(a, b, r).length, W = (Math.PI / 4) * a * b * r * r; assert.ok(n <= W && n >= W - (a + b) * r); }
  assert.equal(drumTones(1, 1, 5).length, 15);
  for (const [a, w] of [[0, 1], [0.6, 2], [Math.PI / 4, 0]]) close(leftHalf(a, w), sum((x) => { const u = Math.SQRT2 * Math.sin(Math.PI * x), v = Math.SQRT2 * Math.sin(2 * Math.PI * x); return (Math.cos(a) * u) ** 2 + (Math.sin(a) * v) ** 2 + Math.sin(2 * a) * u * v * Math.cos(w); }, 0, 0.5));
});

test('heights: places, numbers of small height, maps, multiples of points, Mahler measures, points on curves, abc, orbits', () => {
  const close = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`), divisor = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
  for (const [a, b] of [[2, 3], [5, 4], [1, 6]]) for (const e of [[0, 0, 0], [2, -1, 1], [-2, 2, -2]]) close(localHeights(a, b, e).reduce((s, x) => s + x, 0), Math.log(Math.max(a, b)));
  // Kronecker: the numbers of height 0 and degree ≤ 2 are 0 and the roots of unity of order 1, 2, 3, 4, 6.
  assert.equal(smallNumbers.filter((n) => n.H < 1 + 1e-9).length, 1 + 1 + 1 + 2 + 2 + 2); assert.equal(smallNumbers.filter((n) => n.H <= 1.3).length, 13);
  for (const { d, H, z } of smallNumbers) assert.ok(H >= 1 - 1e-12 && Math.hypot(...z) <= H ** d + 1e-9);
  for (let b = 1; b < 40; b++) for (let a = -40; a < 41; a++) if (divisor(a, b) === 1) { close(heightExcess('s', a, b), 0); const x = heightExcess('i', a, b), y = heightExcess('j', a, b), [p, q, d] = imageOf('i', a, b); assert.ok(Math.abs(x) < Math.log(2) + 1e-9 && y < Math.log(2) && y > Math.log(0.41)); assert.equal(d, a % 2 && b % 2 ? 2 : 1); if (a) close(p / q, (a / b + b / a) / 2); }
  // The addition of points by floating-point numbers, and the limits by doubling exact fractions.
  for (const [k, E] of Object.entries(heightPoints)) {
    const x = Number(E.x), y = Number(E.y), a = Number(E.a), M = pointMultiples(k, 24); assert.equal(y * y, x ** 3 + a * x + Number(E.b)); /** @type {number[] | null} */ let Q = [x, y];
    for (let n = 2; n < 7; n++) { if (!Q) Q = [x, y]; else { const same = Math.abs(Q[0] - x) < 1e-9; if (same && Math.abs(Q[1] + y) < 1e-9) Q = null; else { const l = same ? (3 * x * x + a) / (2 * y) : (Q[1] - y) / (Q[0] - x), u = l * l - Q[0] - x; Q = [u, l * (x - u) - y]; } } const m = M[n - 1]; assert.equal(!m, !Q); if (m && Q) close(Number(m[0]) / Number(m[1]), Q[0], 1e-6); }
    M.forEach((m, i) => assert.ok(Math.abs(heightOf(m) - E.hat * (i + 1) ** 2) < 1)); close(heightOf(M[23]) / 576, E.hat, 2e-3);
  }
  for (let a = -4; a < 5; a++) for (let b = -4; b < 7; b++) for (const [x, y] of mirrorRoots(a, b)) { let v = [1, 0]; for (const c of [a, b, a, 1]) v = [v[0] * x - v[1] * y + c, v[0] * y + v[1] * x]; assert.ok(Math.hypot(v[0], v[1]) < 1e-6 * (1 + Math.hypot(x, y)) ** 4); }
  const least = []; for (let a = -7; a < 8; a++) for (let b = -11; b < 12; b++) { const m = mahlerMeasure(mirrorRoots(a, b)); if (m > 1 + 1e-6) least.push(m); } close(Math.min(...least), 1.7220838, 1e-6); close(mahlerMeasure(polynomialRoots(LEHMER)), 1.1762808, 1e-6);
  // Points on the three curves, counted by a search.
  const square = (/** @type {number} */ n) => n >= 0 && Number.isInteger(Math.sqrt(n));
  for (let k = 0; k < 8; k++) { const B = 2 ** k; let g = 0, e = 1, c = 1; for (let q = 1; q <= B; q++) for (let p = -q; p <= q; p++) if (divisor(p, q) === 1 && square(q * q - p * p)) g += p === q || p === -q ? 1 : 2; for (let q = 1; q <= B; q++) for (let p = -B; p <= B; p++) if (divisor(p, q) === 1) { const s = 4 * p ** 3 + 4 * p * p * q - 8 * p * q * q + q ** 3, t = p * (p - q) * (p - 2 * q) * (p - 5 * q) * (p - 6 * q); if (square(s * q)) e += s ? 2 : 1; if (square(t * q)) c += t ? 2 : 1; } assert.deepEqual([g, e, c], [pointCounts.g[k], pointCounts.e[k], pointCounts.c[k]]); }
  assert.ok(pointCounts.e.every((n, k) => { let s = 0; for (let m = -15; m < 16; m++) for (let j = -15; j < 16; j++) if (canonicalHeight([m, j]) <= k * Math.log(2)) s++; return Math.abs(s - n) < 9; })); close(heightPairing.p * heightPairing.q - heightPairing.pq ** 2, 0.15246, 2e-4);
  for (const n of [12, 72, 97, 360]) { let r = 1; for (let p = 2; p <= n; p++) if (n % p === 0 && [...Array(p).keys()].slice(2).every((q) => p % q)) r *= p; assert.equal(radical(n), r); }
  let best = 0; for (let c = 2; c < 129; c++) for (let a = 1; a < c; a++) if (divisor(a, c) === 1) best = Math.max(best, abcQuality(a, c)); assert.equal(best, abcQuality(3, 128)); assert.ok(best > 1.4 && best < 1.5);
  for (const k of ['z', 'r', 'x']) for (let n = 20; n < 40; n++) assert.ok(angleGap(conjugatesOf(k, n)) < 73); assert.equal(conjugatesOf('z', 12).length, 4); close(mahlerMeasure(conjugatesOf('x', 3)), 1.3247180, 1e-6);
});

test('reciprocity: symbols, classes of primes, powers, Gauss counts, the rectangle, the rules, Gauss sums', () => {
  const P = oddPrimes(60), square = (/** @type {number} */ a, /** @type {number} */ p) => { const r = ((a % p) + p) % p; if (!r) return 0; for (let x = 1; x < p; x++) if ((x * x) % p === r) return 1; return -1; };
  assert.deepEqual(oddPrimes(30), [3, 5, 7, 11, 13, 17, 19, 23, 29]);
  for (const p of P) for (let a = -9; a < p; a++) { assert.equal(jacobiSymbol(a, p), square(a, p)); assert.equal(squareRoots(a, p).length, 1 + square(a, p)); }
  // The Jacobi symbol against its definition by the prime factors.
  for (let n = 3; n < 130; n += 2) { const f = []; for (let m = n, d = 3; m > 1; d += 2) while (m % d === 0) { f.push(d); m /= d; } for (let a = 0; a < n; a++) assert.equal(jacobiSymbol(a, n) + 0, f.reduce((s, p) => s * square(a, p), 1) + 0, `${a}/${n}`); }
  for (const p of [13, 17, 19]) for (let g = 2; g < 13; g++) { const w = powersMod(g, p); assert.equal((p - 1) % w.length, 0); assert.equal(new Set(w).size, w.length); assert.equal((g * inverseMod(g, p)) % p, 1); }
  // Gauss and Eisenstein: both counts give the symbol.
  for (const p of P) for (let a = 1; a < p; a++) { const h = gaussHalf(a, p); assert.equal((-1) ** h.filter((x) => x.up).length, square(a, p)); assert.deepEqual(h.map((x) => x.s).sort((x, y) => x - y), h.map((_, i) => i + 1)); }
  for (const p of P) for (const q of P) if (p !== q) { const { low, up } = diagonalPoints(p, q); assert.equal((-1) ** low.length, square(q, p)); assert.equal((-1) ** up.length, square(p, q)); assert.equal(low.length + up.length, ((p - 1) * (q - 1)) / 4); }
  for (const a of [-1, 2, 3, -3, 5, 7]) assert.ok(primeClasses(a, 4 * Math.abs(a)).every(({ list }) => list.every(([p, s]) => s === list[0][1] && s === square(a, p))));
  // Every order of the rules leads to the same symbol.
  const walk = (/** @type {[number, number]} */ z, /** @type {number} */ s, n = 0) => { assert.ok(n < 60); if (z[0] < 2) return [z[0] ? s : 0]; /** @type {number[]} */ const out = []; for (const k of ['mod', 'two', 'flip']) { const r = symbolRule(k, z); if (typeof r !== 'string') { assert.equal(jacobiSymbol(z[0], z[1]), r.sign * jacobiSymbol(r.pair[0], r.pair[1]) + 0); out.push(...walk(r.pair, s * r.sign, n + 1)); } } return out; };
  for (const [a, n, s] of [[29, 53, 1], [1001, 9907, -1], [91, 221, 0], [30, 77, jacobiSymbol(30, 77)]]) assert.deepEqual([...new Set(walk([a, n], 1))], [s]);
  for (const p of oddPrimes(30)) { const e = gaussPath(p)[p - 1], r = Math.sqrt(p); assert.ok(Math.hypot(e[0] - (p % 4 === 1 ? r : 0), e[1] - (p % 4 === 3 ? r : 0)) < 1e-9); }
});

test('bezout: line and circle, contact, resultant, ellipses, Pascal, cubics through nine points', () => {
  const near0 = (/** @type {number} */ x, e = 1e-6) => assert.ok(Math.abs(x) < e, `${x} is not 0`), value = (/** @type {number[]} */ c, /** @type {number[]} */ z) => c.reduce((s, a) => [s[0] * z[0] - s[1] * z[1] + a, s[0] * z[1] + s[1] * z[0]], [0, 0]);
  for (let m = -2; m <= 2; m += 0.25) for (let t = -2; t <= 2; t += 0.25) { const e = lineOnCircle(m, t), Z = quadraticRoots(e); for (const z of Z) near0(Math.hypot(...value(e, z))); if (Z[0][1] === 0) for (const [x] of Z) near0(x * x + (m * x + t) ** 2 - 1); }
  // The multiplicity is the order of the zero of f(x, mx) at 0.
  const F = /** @type {Record<string, (x: number, y: number) => number>} */ ({ p: (x, y) => y - x * x, c: (x, y) => y * y - x ** 3, n: (x, y) => y * y - x ** 3 - x * x });
  for (const [k, C] of Object.entries(contactCurves)) for (let m = -2; m <= 2; m += 0.5) { const f = (/** @type {number} */ x) => F[k](x, m * x), h = 1e-3, o = Math.round(Math.log(Math.abs(f(2 * h) / f(h))) / Math.log(2)); assert.equal(C.mult(m), o); near0(f(C.rest(m))); for (const t of [-1.5, 0.3, 1]) near0(F[k](...C.at(t))); }
  // The resultant against the Sylvester determinant for y² + (x² − 4) and y + (c − x²).
  for (let c = -2; c <= 5; c += 0.25) { const R = circleResultant(c); for (const x of [-2, 0.5, 3]) { const a = x * x - 4, b = c - x * x; near0(value(R, [x, 0])[0] - (b * b + a), 1e-9); } const Z = resultantZeros(c); assert.equal(Z.length, 4); for (const z of Z) near0(Math.hypot(...value(R, z))); }
  assert.equal(rootGroups(resultantZeros(2)).length, 3); assert.equal(rootGroups(resultantZeros(4.25)).length, 2);
  for (let a = -2.5; a <= 2.5; a += 0.5) for (let b = -1.5; b <= 1.5; b += 0.5) { const { real, other } = ellipsesMeet([a, b]); assert.ok(other >= 0 && other % 2 === 0); for (const { z: [x, y] } of real) { near0(x * x / 4 + y * y - 1); near0((x - a) ** 2 + (y - b) ** 2 / 4 - 1); } let s = 0, was = 0; for (let i = 0; i <= 7200; i++) { const t = (i * Math.PI) / 3600 + 1e-4, v = Math.sign((2 * Math.cos(t) - a) ** 2 + (Math.sin(t) - b) ** 2 / 4 - 1); if (was && v !== was) s++; was = v; } assert.equal(real.filter((r) => r.m % 2).length, s); }
  assert.deepEqual(ellipsesMeet([-1, 0]).real.map((r) => r.m).sort(), [1, 1, 2]);
  // Pascal: the three points are on one line for many hexagons.
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 200; i++) { const w = Array.from({ length: 6 }, () => rnd() * 360), X = pascalPoints(w); if (X.every(Boolean)) { const [p, q, r] = /** @type {number[][]} */ (X), d = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); near0(d / (1 + Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.hypot(r[0] - p[0], r[1] - p[1])), 1e-5); } }
  assert.equal(lineCross([0, 0], [1, 1], [0, 1], [2, 3]), null); assert.deepEqual(pascalPoints([0, 60, 120, 180, 240, 300]), [null, null, null]);
  for (let k = -3; k <= 3; k += 0.125) { const y = cubeRoots(k); assert.equal(y.length, Math.abs(k) < 2 / Math.sqrt(27) ? 3 : 1); for (const v of y) near0(v ** 3 - v - k); }
  for (const [c, n] of [[[1, -3, 3, -1], 1], [[1, 0, -1, 0], 3], [[1, 0, 0, 0], 1], [[1, -3, 3, 3], 3]]) assert.equal(rootGroups(bezoutRoots(/** @type {number[]} */ (c))).length, n);
});

test('cohomology and duality: crossings, closed functions, intersection numbers, products, dual paths, circle bundles', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y) => assert.ok(Math.abs(x - y) < 1e-6, `${x} is not ${y}`), length = (/** @type {number[][]} */ z) => z.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - z[i][0], p[1] - z[i][1]), 0);
  for (let p = -2; p <= 2; p++) for (let q = -2; q <= 2; q++) for (let w = 0; w <= 3; w++) { const z = torusLoop(p, q, w); assert.equal(cutCrossings(z, 0).reduce((s, x) => s + x.s, 0), p); assert.equal(cutCrossings(z, 1).reduce((s, x) => s + x.s, 0), q); const runs = wrapPath(z); near(runs.reduce((s, r) => s + length(r), 0), length(z)); for (const [x, y] of runs.flat()) assert.ok(x > -1e-9 && x < 1 + 1e-9 && y > -1e-9 && y < 1 + 1e-9); }
  // Closed functions and differences, against all functions on the corners: the torus and the Klein bottle have one corner, the projective plane two.
  for (const k of ['T', 'K', 'P']) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) for (const two of [false, true]) { const r = closedOnEdges(k, [a, b, c], two), same = (/** @type {number} */ x, /** @type {number} */ y) => (two ? (x - y) % 2 === 0 : x === y); assert.equal(r.exact, [-3, -2, -1, 0, 1, 2, 3].some((f) => same(a, k === 'P' ? f : 0) && same(b, k === 'P' ? -f : 0) && same(c, 0))); if (r.exact) assert.ok(r.closed); if (!two && r.closed && k === 'P') assert.ok(r.exact); if (!two && r.closed && k === 'K') assert.equal(a, 0); }
  assert.deepEqual([closedOnEdges('P', [1, 0, 1], true).closed, closedOnEdges('P', [1, 0, 1], true).exact], [true, false]);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (let d = -2; d <= 2; d++) if ((a || b) && (c || d)) { const A = torusLines([a, b], 0.3), B = torusLines([c, d], 0.62), X = loopsMeet(A, B); assert.equal(X.length, Math.abs(loopDot([a, b], [c, d]))); for (const [x, y] of X) for (const F of [A, B]) assert.ok(F.c.some((e) => { const v = F.d[0] * y - F.d[1] * x - e; return Math.abs(v - Math.round(v)) < 1e-6; })); }
  assert.deepEqual(bettiProduct([1, 2, 1], [1, 1]), [1, 3, 3, 1]); assert.deepEqual(bettiProduct([1, 0, 1], [1, 0, 1]), [1, 0, 2, 0, 1]);
  // The difference of a function on the nine corners is closed with the values 0; the number of odd squares is even.
  for (let m = 0; m < 512; m++) { const f = (/** @type {number} */ i, /** @type {number} */ j) => (m >> (3 * (i % 3) + (j % 3))) & 1, E = new Set(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (f(i, j) !== f(i + 1, j)) E.add(`h${i}${j}`); if (f(i, j) !== f(i, j + 1)) E.add(`v${i}${j}`); } assert.equal(oddSquares(E).length, 0); assert.deepEqual(edgeValues(E), [0, 0]); E.has(`h${m % 3}1`) ? E.delete(`h${m % 3}1`) : E.add(`h${m % 3}1`); assert.equal(oddSquares(E).length, 2); }
  for (const d of [0.1, 0.25, 0.4]) for (let x = -2; x <= 2; x += 0.125) { near(stripStairs(x + 1, d) - stripStairs(x, d), 1); assert.ok(stripStairs(x + 0.01, d) >= stripStairs(x, d) - 1e-12); }
  assert.deepEqual(circleTotal(2, 3), ['ℤ', '0', 'ℤ/3', 'ℤ']); assert.deepEqual(circleTotal(2, 0), ['ℤ', 'ℤ', 'ℤ', 'ℤ']); assert.deepEqual(circleTotal(4, -1), ['ℤ', '0', '0', '0', '0', 'ℤ']); assert.deepEqual(circlePage(4, 2, 3), [['ℤ', '0'], ['ℤ/2', '0'], ['ℤ/2', 'ℤ']]);
  for (let m = 0; m < 8; m++) { const h = [1, 2, 4].map((b) => (m & b ? 1 : -1)); assert.equal(copyMeets([1, ...h, -1]) % 2, 1); assert.equal(copyMeets([1, ...h, 1]) % 2, 0); }
});

test('morse theory: lakes and islands, indices, torus, bands, circle, descent, families', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  assert.deepEqual(landSpots.map((s) => s.i), [0, 0, 1, 1, 2]); for (const s of landSpots) near(Math.hypot(...heightSlope(landHeight, s.z)), 0, 1e-5);
  // Lakes and islands against a flood fill of the map.
  for (let v = -5; v <= 12; v++) { const c = v / 10, n = 120, wet = (/** @type {number} */ i, /** @type {number} */ j) => landHeight(-1.8 + (3.6 * i) / n, -1.6 + (3.2 * j) / n) <= c, seen = new Set(), count = (/** @type {boolean} */ w) => { let k = 0; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { if (wet(i, j) !== w || seen.has(i * 999 + j)) continue; k++; const todo = [[i, j]]; seen.add(i * 999 + j); while (todo.length) { const [a, b] = /** @type {number[]} */ (todo.pop()); for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (p >= 0 && q >= 0 && p <= n && q <= n && wet(p, q) === w && !seen.has(p * 999 + q)) { seen.add(p * 999 + q); todo.push([p, q]); } } } return k; }; const f = landFlood(c); assert.equal(count(true), f.lakes, `lakes at ${c}`); assert.equal(count(false) - 1, f.islands, `islands at ${c}`); assert.equal(levelCurves(landHeight, c, [-1.8, 1.8, -1.6, 1.6]).length, f.lakes + f.islands); }
  near(belowLevel((x, y) => x * x + y * y, 1, [-1.5, 1.5, -1.5, 1.5]).reduce((s, r) => s + r[2] * r[3], 0), Math.PI, 0.01);
  for (let a = -4; a <= 4; a++) for (let b = -3; b <= 3; b++) for (let c = -4; c <= 4; c++) { const { low, high, dir } = formEigen([a, b, c]); near(low * high, a * c - b * b); near(low + high, a + c); near(a * dir[0] + b * dir[1], low * dir[0]); near(b * dir[0] + c * dir[1], low * dir[1]); const D = a * c - b * b; for (const s of negativePart([a, b, c], 2.4, 2.1)) for (let i = 1; i < s.length; i++) { const p = s[i], q = s[i % (s.length - 1) + 1], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; assert.ok(a * p[0] ** 2 + 2 * b * p[0] * p[1] + c * p[1] ** 2 < 1e-6 && Math.abs(p[0]) < 2.4001 && Math.abs(p[1]) < 2.1001); if (i < s.length - 1) near(Math.max(Math.abs(x) / 2.4, Math.abs(y) / 2.1), 1); } assert.equal(formIndex([a, b, c]), D === 0 ? -1 : D < 0 ? 1 : a > 0 ? 0 : 2); }
  for (let t = -4; t <= 4; t++) { const f = torusHeight(t), P = torusPeaks(t); assert.deepEqual(P.map((z) => formIndex(secondDerivatives(f, z))), [0, 1, 1, 2]); for (const k of [1, 2]) { const D = torusDescents(t, k); for (const { path, end } of D) { assert.equal(end, k === 2 && !t ? 1 : 0); for (let i = 2; i < path.length; i++) assert.ok(f(...path[i]) <= f(...path[i - 1]) + 1e-6); for (const p of torusPieces(path).flat()) assert.ok(p.every((x) => x > -0.2501 && x < 0.7501)); } } }
  near(criticalPoint((x, y) => (x - 1) ** 2 + (y + 2) ** 2, [0, 0])[0], 1, 1e-4);
  // Two bands: the sides of a straight band keep the orientation, so the number of rims is odd; closed surfaces by their Euler characteristic.
  const CHI = /** @type {Record<string, number>} */ ({ sphere: 2, torus: 0, 'Klein bottle': 0, 'projective plane': 1 }); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) for (let d = 0; d < 8; d++) if (new Set([a, b, c, d]).size === 4) for (const u of [false, true]) for (const v of [false, true]) { const n = bandRims([[a, b], [c, d]], [u, v]), inside = (/** @type {number} */ x) => x > Math.min(a, b) && x < Math.max(a, b), mixed = inside(c) !== inside(d); assert.equal(n, u || v ? (mixed ? (u && v ? 2 : 1) : u && v ? 1 : 2) : mixed ? 1 : 3); assert.equal(CHI[closedSurface(n, !u && !v)], n - 1); }
  let seed = 5; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 300; i++) { const h = Array.from({ length: 8 }, () => Math.floor(rnd() * 7) - 3), t = circleTurns(h); assert.equal(t.min, t.max); if (new Set(h).size > 1) assert.ok(t.min >= 1); } assert.deepEqual(circleTurns([0, 2, -1, 1, -3, 0, -1, 3]), { min: 4, max: 4 });
  for (let s = -3; s <= 3; s++) for (let t = -1; t <= 3; t++) { const C = familyPoints(s, t); assert.equal(C.reduce((n, c) => n + c.m, 0) % 2, 1); C.forEach((c, i) => { near(c.x ** 3 - t * c.x + s, 0); near((familyValue(s, t, c.x + 1e-3) - familyValue(s, t, c.x - 1e-3)) / 2e-3, 0, 1e-5); if (i) assert.ok(c.x > C[i - 1].x); if (c.m > 1) near(3 * c.x ** 2 - t, 0); }); }
});

test('Calabi–Yau manifolds: orders, Chern numbers, Hodge numbers, periods', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const o = formOrders(a, b); assert.equal(o[0] + o[1] + o[2], -2); assert.ok(Math.min(...o) < 0); }
  // Plane curves by their genus; surfaces by Noether's formula 12(1 + p) = K·K + e.
  for (let d = 1; d <= 6; d++) { assert.equal(chiFromChern(2, [d]) + 0, 2 - 2 * binomials(d - 1, 2)); assert.equal(chiFromChern(3, [d]), 12 * (1 + binomials(d - 1, 3)) - d * (d - 4) ** 2); for (let N = 2; N <= 5; N++) assert.equal(chernCoefficients(N, [d])[1], N + 1 - d); }
  // The threefolds of the chart: the number from Chern classes and from the Hodge numbers.
  for (const [k, e] of /** @type {[string, number][]} */ ([['q', chiFromChern(4, [5])], ['u', chiFromChern(5, [2, 4])], ['v', chiFromChern(5, [3, 3])], ['w', chiFromChern(7, [2, 2, 2, 2])], ['s', 0], ['z', -27 / 3 + 27 * 3]])) assert.equal(2 * (threefolds[k].a - threefolds[k].b), e);
  for (let a = 1; a <= 6; a++) for (let b = 0; b <= 6; b++) { const row = Array(7).fill(0); for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) { const h = hodgeEntry(a, b, p, q); row[p + q] += h; for (const [s, t] of hodgeOrbit(p, q)) assert.equal(hodgeEntry(a, b, s, t), h); } assert.deepEqual(row, [1, 0, a, 2 + 2 * b, a, 0, 1]); }
  // tau is i·K(1 − x)/K(x) for a real parameter x, with K from the arithmetic-geometric mean.
  const agm = (/** @type {number} */ x) => { let a = 1, b = Math.sqrt(1 - x); for (let i = 0; i < 40; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return 1 / a; };
  for (const x of [0.05, 0.25, 0.4]) { const z = legendreTau(x, 0); near(z[0], 0); near(z[1], agm(1 - x) / agm(x)); }
  for (const w of [-1, 1]) { const z = tauTurn(0, 0), y = tauTurn(0, w); near(y[0], z[0] + 2 * w); near(y[1], z[1]); const u = tauTurn(1, 0)[1], v = tauTurn(1, w), n = 1 + 4 * u * u; near(v[0], (-2 * w * u * u) / n); near(v[1], u / n); }
  for (const o of [0, 1]) for (let t = -1; t < 1; t += 1 / 64) { const a = tauTurn(o, t), b = tauTurn(o, t + 1 / 64); assert.ok(a[1] > 0 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1); }
  assert.deepEqual([fractionText(6, 3), fractionText(2, 6), fractionText(3, 2)], ['2', '1/3', '3/2']);
});

test('Birch and Swinnerton-Dyer: points, counts, L-functions, heights, both sides of the formula', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  /** @typedef {{ x: [bigint, bigint], y: [bigint, bigint] }} Point */
  const f = birchCurves.B.f, O = /** @type {Point} */ ({ x: [0n, 1n], y: [0n, 1n] }), on = (/** @type {number[]} */ c, /** @type {any} */ P) => { const [a, b, d] = c.map(BigInt), [x, X] = P.x, [y, Y] = P.y; assert.equal((y * y + y * Y) * X ** 3n, (x ** 3n + a * x * x * X + b * x * X * X + d * X ** 3n) * Y * Y); };
  for (let n = 1; n <= 16; n++) { const P = multiplePoint(f, n, O); on(f, P); assert.deepEqual(addRational(f, P, multiplePoint(f, -n, O)), null); if (n > 2) assert.deepEqual(addRational(f, multiplePoint(f, n - 2, O), multiplePoint(f, 2, O)), P); }
  assert.deepEqual(negativePoint(O), { x: [0n, 1n], y: [-1n, 1n] });
  // The five points of finite order on A.
  assert.equal(multiplePoint(birchCurves.A.f, 5, O), null);
  for (const k of Object.keys(birchCurves)) for (const p of primeList(31)) { const [a, b, c] = birchCurves[k].f; let n = 0; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y + y - x ** 3 - a * x * x - b * x - c) % p === 0) n++; assert.equal(solutionCount(birchCurves[k].f, p), n); assert.ok(birchCurves[k].N % p === 0 || Math.abs(p - n) <= 2 * Math.sqrt(p)); }
  // The coefficients for N = 11 are those of the product of (1 − qⁿ)²(1 − q¹¹ⁿ)² times q.
  let E = [1, ...Array(60).fill(0)]; for (let n = 1; n <= 60; n++) for (const m of [n, n, 11 * n, 11 * n]) E = E.map((v, i) => v - (i >= m ? E[i - m] : 0)); const A = heckeNumbers('A', 60); for (let n = 1; n <= 60; n++) assert.equal(A[n] + 0, E[n - 1] + 0);
  // Where the Euler product converges well it gives the same value.
  for (const k of ['A', 'B', 'C']) { let v = 1; for (const p of primeList(3000)) { const a = p - solutionCount(birchCurves[k].f, p); v /= 1 - a * p ** -3 + (birchCurves[k].N % p ? p ** -5 : 0); } near(realL(k, 3), v, 1e-5); }
  for (const [k, sha] of /** @type {[string, number][]} */ ([['A', 1], ['B', 1], ['C', 1], ['D', 1], ['S', 4]])) { const c = birchCurves[k]; near(leadingValue(k), (sha * c.omega * c.reg) / c.tors ** 2, 2e-5); assert.ok(productGrowth(k).length > 500); }
  // Heights from the digits of 32P.
  const h = (/** @type {number} */ a, /** @type {number} */ b) => { let P = addRational(birchCurves.C.f, multiplePoint(birchCurves.C.f, a, { x: [-1n, 1n], y: [1n, 1n] }), multiplePoint(birchCurves.C.f, b, O)); for (let i = 0; i < 5; i++) P = addRational(birchCurves.C.f, P, P); const X = /** @type {Point} */ (P).x, size = (/** @type {bigint} */ n) => { const s = String(n).replace('-', ''); return Math.log(Number('0.' + s.slice(0, 15))) + s.length * Math.LN10; }; return Math.max(size(X[0]), size(X[1])) / 1024; };
  for (const [a, b] of [[1, 0], [0, 1], [1, 1], [2, -1]]) near(h(a, b), birchPairing([a, b], [a, b]), 0.003); near(heightMatrix[0] * heightMatrix[2] - heightMatrix[1] ** 2, birchCurves.C.reg, 1e-6);
  for (const p of primeList(47)) { const Z = quarticSolutions(p); assert.ok(Z.length > 0); for (const [x, y] of Z) assert.equal(((2 * y * y - x ** 4 + 17) % p) + 0, 0); }
});

test('K-theory: classes, gluings, characters, an index', () => {
  const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  assert.equal(columnDet([2, 1], [1, 1]), 1); assert.equal(columnDet([1, 0], [0, -1]), -1);
  assert.deepEqual(Object.values(finiteGroups).map((g) => g.parts.reduce((a, b) => a * b, 1)), [4, 4, 6, 12, 12]);
  // Trace and determinant of diag(z, 1) R diag(1, z) R⁻¹, multiplied out.
  for (const a of [0, 0.4, 1, Math.PI / 2]) for (const t of [0.1, 0.3, 0.5, 0.8]) {
    const [p, q] = gluingAngles(a, t).map((x) => 2 * Math.PI * x), c = Math.cos(a) ** 2, s = Math.sin(a) ** 2, u = 2 * Math.PI * t;
    near(Math.cos(p) + Math.cos(q), 2 * c * Math.cos(u) + s * (1 + Math.cos(2 * u)), 1e-7); near(Math.sin(p) + Math.sin(q), 2 * c * Math.sin(u) + s * Math.sin(2 * u), 1e-7); near(p + q, 2 * u, 1e-7);
  }
  // The stable groups repeat with the period 2, and the first unstable group has n! elements.
  for (let n = 1; n < 6; n++) { for (let m = 1; m < 10; m++) if (stableRank(n, m)) assert.equal(sphereBundles[n - 1][m - 1], m % 2 ? 0 : -1); if (n > 1 && n < 5) assert.equal(sphereBundles[n - 1][2 * n], [2, 6, 24][n - 2]); }
  // ch(H) ch(H) = ch(H²), and the tangent bundle has Euler number 3.
  const [r, x, y] = chernCharacter(0, 1, 0); assert.deepEqual([r * r, 2 * r * x, 2 * r * y + x * x], chernCharacter(0, 0, 1)); { const [n, c1, c] = chernCharacter(-1, 3, 0); assert.equal(n, 2); assert.equal((c1 * c1) / 2 - c, 3); }
  for (const [a, b] of /** @type {[[number, number], [number, number]][]} */ ([[[0.4, 0.2], [-1.2, 0.8]], [[0.2, 0], [-0.6, 0.2]], [[1.4, 0], [0, -1.4]]])) for (const m of [0, 1, 2]) { let w = 0; for (let i = 0; i < 400; i++) { const p = toeplitzSymbol(a, b, m, i / 400), q = toeplitzSymbol(a, b, m, (i + 1) / 400); w += Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]); } near(-w / (2 * Math.PI), toeplitzIndex(a, b, m) ?? NaN); }
  assert.deepEqual([circleSide([0.6, 0.8]), circleSide([0, 0]), circleSide([1, 0.2])], [0, 1, -1]); assert.equal(toeplitzIndex([1, 0], [0, 0], 1), null);
});

test('elementary topos theory: truth values, subobjects and adjoints', () => {
  const T = TOPOS, bits = (/** @type {number} */ m, /** @type {number} */ n) => Array.from({ length: n }, (_, i) => !!((m >> i) & 1));
  // For each subobject in time, the characteristic map respects the steps.
  let count = 0; for (let m = 0; m < 512; m++) { const b = bits(m, 9), S = [b.slice(0, 4), b.slice(4, 7), b.slice(7)]; if (T.leaks(S).length) continue; count++; T.NEXT.forEach((r, k) => r.forEach((j, i) => { const t = T.wait(S, k, i); assert.equal(T.wait(S, k + 1, j), t === 0 || t === Infinity ? t : t - 1); })); }
  assert.equal(count, (1 + 5) * (1 + 3 * 3));
  // Implication is the right adjoint of "and"; u lies below v if u is true later.
  const V = [0, 1, 2, Infinity]; for (const u of V) for (const p of V) for (const q of V) assert.equal(u >= T.implies(p, q), T.both(u, p) >= q); assert.equal(T.not(T.not(1)), 0);
  for (const to of [[2, 2, 2], [0, 2, 2], [0, 1, 2], [0, 0, 1], [1, 1, 1]]) assert.equal(T.subs(to).length, [0, 1].reduce((n, y) => n * (1 + 2 ** to.filter((v) => v === y).length), 1));
  { const P = ['a', 'b', 'c', 'd']; let n = 0; for (let m = 0; m < 16; m++) if (T.sieve(P.filter((_, i) => (m >> i) & 1))) n++; assert.equal(n, 6); }
  assert.deepEqual(T.EDGES.map((_, e) => T.grade([true, true, true, false], [true, false, false, false, false], e)), [1, 2, 3, 4, 2]);
  for (const k of [1, 2, 3]) { let n = 0; for (let m = 0; m < 128; m++) { const S = bits(m, 7); if (T.stable(k, S)) { n++; assert.ok(T.stable(k, S.map((s) => !s))); } } assert.equal(n, 2 ** (k + 1)); }
  for (let m = 0; m < 32; m++) for (let t = 0; t < 8; t++) { const S = bits(m, 5), U = bits(t, 3); assert.equal(T.within(S, T.pre(U)), T.within(T.some(S), U)); assert.equal(T.within(T.pre(U), S), T.within(U, T.all(S))); }
});

test('infinity-categories: pieces, loops and the rule for a tetrahedron', () => {
  const T = COHERENCE, sub = (/** @type {number[][]} */ E, /** @type {number} */ m) => E.filter((_, i) => (m >> i) & 1);
  assert.equal(T.pieces(5, []), 5); assert.equal(T.pieces(3, [[0, 1], [1, 2], [2, 0]]), 1); assert.equal(T.loops(3, [[0, 1], [1, 2], [2, 0]]), 1); assert.equal(T.loops(2, [[0, 1], [0, 1], [0, 1]]), 2);
  // Four arrows: three pieces never come with a loop.
  for (let m = 0; m < 32; m++) { const E = sub(T.SIDES, m); if (T.pieces(4, E) === 3) assert.equal(T.loops(4, E), 0); }
  // The rule for a tetrahedron: a change of the three choices on a horn is made good by the last triangle.
  const R = [-2, -1, 0, 1, 2]; for (const a of R) for (const b of R) for (const c of R) assert.equal(T.defect([a, b, c, a - b + c]), 0); assert.equal(T.defect([0, 0, 0, 2]), -2);
  // The numbers of a tetrahedron that come from numbers on its edges always fit together.
  { const e = { '01': 3, '02': -1, '03': 4, 12: 1, 13: -5, 23: 9 }, d = (/** @type {string} */ x, /** @type {string} */ y, /** @type {string} */ z) => e[/** @type {'01'} */ (y + z)] - e[/** @type {'01'} */ (x + z)] + e[/** @type {'01'} */ (x + y)]; assert.equal(T.defect([d('1', '2', '3'), d('0', '2', '3'), d('0', '1', '3'), d('0', '1', '2')]), 0); }
});

test('theta-functions: the transformation law, sums of squares and beads', () => {
  const T = THETA, near = (/** @type {number} */ a, /** @type {number} */ b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  for (const t of [0.1, 0.5, 1, 3]) near(T.theta(0, t)[0], T.theta(0, 1 / t)[0] / Math.sqrt(t)); near(T.theta(2.3, 0.2)[0], T.theta(0.3, 0.2)[0]);
  for (let m = 1; m <= 57; m++) assert.equal(T.solve([1, 0, 1], m).length, 4 * (T.divisors(m, 1) - T.divisors(m, 3)));
  assert.deepEqual([2, 4, 6, 8, 14].map((m) => T.solve([2, 2, 2], m).length), [6, 0, 6, 6, 12]);
  assert.deepEqual(T.power(24, 5), [1, -24, 252, -1472, 4830, -6048]); assert.deepEqual(T.power(1, 7), [1, -1, -1, 0, 0, 1, 0, 1]);
  // Each state of the eight places: twice the energy is n squared plus twice the number of steps.
  for (let m = 0; m < 256; m++) { const S = Array.from({ length: 8 }, (_, i) => ((m >> i) & 1) === 1), { charge, energy } = T.state(S); assert.equal(energy, charge * charge + 2 * T.parts(S).reduce((a, b) => a + b, 0)); }
});

test('fixed-point theorems: orbits, labels, counts and budgets', () => {
  const F = FIXPOINT, near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  for (const s of [-0.9, -0.5, 0.5, 0.9, 1.5]) for (const x0 of [0.1, 0.35, 0.8]) { let x = x0; for (let i = 0; i < 400; i++) x = F.ramp(s, x); near(x, F.goal(s, x0) ?? NaN, 1e-6); }
  assert.equal(F.goal(-1, 0.1), null); assert.equal(F.goal(-2, 0.5), 0.5);
  for (const s of [0.125, 0.5, 1]) for (const a of [0, 1, 3]) { const p = F.rest(s, a) ?? [9, 9], q = F.whirl(s, a, p); near(p[0], q[0]); near(p[1], q[1]); assert.ok(Math.hypot(...p) < 1 + 1e-9); }
  // Sperner: the number of full triangles is odd for each permitted labeling.
  const G = F.grid(4); assert.equal(G.length, 15); assert.equal(F.cells(4).length, 16); for (let t = 0; t < 200; t++) assert.equal(F.full(4, G.map((p, i) => { const m = [0, 1, 2].filter((k) => p[k] > 0); return m[(t * 7 + i * i * (t + 3)) % m.length]; })).length % 2, 1);
  { let x = Array(10).fill(0); for (let i = 0; i < 5; i++) { const y = F.push(x, false); near(F.apart(x, y), i ? Math.SQRT2 : 1); x = y; } }
  for (const d of [-3, -2, -1, 0, 2, 3]) for (const c of [0, 0.25, 0.875]) { const Z = F.meets(d, c) ?? []; assert.equal(Z.length, Math.abs(1 - d)); for (const x of Z) { const v = d * x + c - x; near(v, Math.round(v)); } }
  assert.equal(F.meets(1, 0), null); assert.deepEqual(F.meets(1, 0.5), []);
  assert.deepEqual([F.caught(0.8, 0.2, 0.45, false), F.caught(0.8, 0.2, 0.45, true), F.caught(0.2, 0.8, 0.45, true)], [[], [0.45], [0.2, 0.45, 0.8]]);
  assert.deepEqual([F.climb(0), F.climb(1), F.climb(2)], [0.5, 1.5, 2]); near(F.partial(3, 2), 1 + 2 + 2 + 8 / 6);
});

test('simplicial sets: maps, faces, homology and horns', () => {
  const T = NERVE, lists = (/** @type {number} */ m, /** @type {number} */ n) => { /** @type {number[][]} */ let L = [[]]; for (let i = 0; i <= m; i++) L = L.flatMap((x) => Array.from({ length: n + 1 }, (_, v) => [...x, v])); return L; };
  const M = lists(2, 3).filter(T.rising); assert.deepEqual([1, 2, 3].map((k) => M.filter((f) => new Set(f).size === k).length), [4, 12, 4]);
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.deepEqual(T.face(T.face([5, 6, 7, 8], j), i), T.face(T.face([5, 6, 7, 8], i), j - 1));
  for (let i = 0; i < 4; i++) for (const k of [i, i + 1]) assert.deepEqual(T.face(T.twice([5, 6, 7, 8], i), k), [5, 6, 7, 8]);
  // One triangle: the Euler number is also 1 − rank H₁ + rank H₂.
  const orders = new Set(); for (const a of 'abp') for (const b of 'abp') for (const c of 'abp') { const g = T.glued(a, b, c); assert.equal(g.chi, 1 - g.rank + g.top); orders.add(g.rank ? 0 : g.torsion); } assert.deepEqual([...orders].sort(), [0, 1, 2]);
  assert.deepEqual([T.glued('p', 'p', 'p').top, T.glued('a', 'a', 'p').torsion, T.glued('a', 'a', 'a').torsion, T.glued('a', 'a', 'a').rank], [1, 2, 1, 0]);
  assert.deepEqual([T.holes([], false), T.holes(['f', 'g'], false), T.holes(['f', 'g', 'k'], false), T.holes(['f', 'g', 'h'], true), T.holes(['h', 'k'], false), T.holes(['f', 'g', 'h', 'k'], true)], [0, 0, 1, 0, 1, 1]);
  for (let p = 0; p < 5; p++) for (let q = 0; q < 5; q++) { assert.equal(T.third(1, p, q), p + q); assert.equal(p + T.third(0, p, q), q); assert.equal(T.third(2, p, q) + p, q); }
  assert.equal(T.height([0, 50]), 50); assert.equal(T.height([0, -90]), -90); assert.ok(T.height([40, -10]) < 0);
});

test('modular-curves: index, cusps, genus, old forms, periods and orders', () => {
  const T = LEVEL, R = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // The classical formulas against the action on the points (c : d) modulo N.
  for (let N = 1; N <= 30; N++) {
    const U = R(1, N).filter((u) => T.gcd(u, N) === 1), key = (/** @type {number} */ c, /** @type {number} */ d) => U.map((u) => [(((u * c) % N) + N) % N, (((u * d) % N) + N) % N].join()).sort()[0], X = new Set(R(0, N - 1).flatMap((c) => R(0, N - 1).filter((d) => T.gcd(T.gcd(c, d), N) === 1).map((d) => key(c, d))));
    const P = [...X].map((s) => s.split(',').map(Number)), fixed = (/** @type {(c: number, d: number) => string} */ f) => P.filter(([c, d]) => f(c, d) === key(c, d)).length, seen = new Set(); let cusps = 0; for (const [c, d] of P) if (!seen.has(key(c, d))) { cusps++; for (let k = 0; k < N; k++) seen.add(key(c, d + k * c)); }
    assert.deepEqual([X.size, fixed((c, d) => key(d, -c)), fixed((c, d) => key(d, -c - d)), cusps], [T.data(N).index, T.data(N).two, T.data(N).three, T.data(N).cusps], `N = ${N}`);
    assert.equal(new Set(T.farey(12).map(([a, c]) => T.cusp(a, c, N).join())).size, N < 13 ? T.data(N).cusps : new Set(T.farey(12).map(([a, c]) => T.cusp(a, c, N).join())).size);
  }
  assert.deepEqual(R(1, 50).filter((N) => !T.data(N).genus), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 16, 18, 25]); assert.deepEqual([11, 22, 23, 26, 37, 44].map(T.fresh), [1, 0, 2, 2, 2, 1]);
  assert.deepEqual(T.eleven(7), [0, 1, -2, -1, 2, 1, 2, -2]); assert.ok(Math.abs(T.integral(0, 0.02)[0] - T.W / 5) < 1e-9);
  // Two points of one orbit have the same place on the torus.
  { const z = [0.13, 0.4], n = (11 * z[0] + 1) ** 2 + (11 * z[1]) ** 2, w = [(z[0] * (11 * z[0] + 1) + 11 * z[1] ** 2) / n, z[1] / n], p = T.fold(T.integral(z[0], z[1])), q = T.fold(T.integral(w[0], w[1])); assert.ok(Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6, `${p} ${q}`); }
  assert.deepEqual([[3, 0], [3, 3], [2, 1], [4, 2], [-2, 2], [0, 1], [3, 1]].map(([b, c]) => T.order(b, c)), [4, 5, 6, 7, 7, -1, 0]); assert.deepEqual(T.roots(11, -7), [9, 13]);
});

test('additive-number-theory: sumsets, squares, remainders, sums of arrows and Bernoulli numbers', () => {
  const T = ADDITIVE, R = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  // Every set of four numbers from 0 to 7 has 7 to 10 sums, and 7 only for equal steps.
  for (const a of R(0, 7)) for (const b of R(a + 1, 7)) for (const c of R(b + 1, 7)) for (const d of R(c + 1, 7)) { const n = Object.keys(T.sums([a, b, c, d])).length; assert.ok(n >= 7 && n <= 10); assert.equal(n === 7, b - a === c - b && c - b === d - c); }
  for (const [p, m] of Object.entries(T.ROOT)) assert.equal((m * m + 1) % +p, 0);
  for (const n of R(1, 60)) assert.equal(T.onCircle(n).length, 4 * (T.divisors(n, 1).length - T.divisors(n, 3).length));
  // Legendre and Gauss: four squares are needed exactly for the numbers 4^a(8b + 7).
  T.fewest(300).forEach((f, n) => { let m = n; while (m && m % 4 === 0) m /= 4; assert.equal(f === 4, m % 8 === 7, String(n)); assert.ok(f <= 4); });
  assert.deepEqual([...T.reach(3, 9, 3)].sort(), [0, 1, 2, 3, 6, 7, 8]); assert.deepEqual([T.reach(3, 9, 4).size, T.reach(4, 16, 14).size, T.reach(4, 16, 15).size], [9, 15, 16]);
  for (const [m, k] of [[2, 2], [3, 4], [4, 6]]) for (const t of [0, 0.3, 1]) near(T.shadow(m, k, t), T.shadow(m, k, 2)); near(3 * T.shadow(3, 4, 0.7), 9 / 8);
  near(Math.hypot(...T.walk(0.5, 12)[12]), 0); for (const [q, h] of [[2, 0], [3, 1 / Math.sqrt(3)], [4, Math.SQRT1_2], [5, 1 / Math.sqrt(5)], [6, 0], [8, 0.5]]) near(T.gauss(1, q), h);
  for (const n of R(1, 10)) { near(T.formula(1, n, 2), T.power(1, n)); near(T.formula(2, n, 3), T.power(2, n)); near(T.formula(3, n, 3), T.power(3, n)); }
  near(T.BER[1], -1 / 2); near(T.BER[4], -1 / 30); near(T.BER[12], -691 / 2730, 1e-7); near(T.series(1, 20), 1 / (Math.E - 1)); near(T.poles(0.5, 7), 2 / 15); near(T.em(6, 6), Math.PI ** 2 / 6);
});

test('mirror-symmetry: dual polygons, the numbers of the quintic, periods and shears', () => {
  const T = MIRROR, P = /** @type {[number, number][]} */ ([]); for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) if (x || y) P.push([x, y]);
  // For each triangle and its dual with whole corners, the two numbers of boundary points add up to 12.
  let found = 0; const rim = new Set(); for (const p of P) for (const q of P) for (const r of P) { const H = T.hull([p, q, r]); if (H.length < 3 || !T.inside(H)) continue; const D = T.dual(H); assert.ok(D.flat().every((v) => Math.abs(v) <= 3)); if (!D.flat().every((v) => Math.abs(v - Math.round(v)) < 1e-9)) continue; const n = T.rim(D.map((z) => /** @type {[number, number]} */ ([Math.round(z[0]), Math.round(z[1])]))); assert.equal(T.rim(H) + n, 12); rim.add(n); found++; }
  assert.ok(found > 50 && rim.has(9));
  // The mirror theorem: the series of the quintic, computed again from the periods with exact fractions.
  const g = (/** @type {bigint} */ a, /** @type {bigint} */ b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a || 1n; }, fr = (/** @type {bigint} */ n, d = 1n) => { const k = g(n, d); return [n / k, d / k]; }, N = 6;
  const add = (/** @type {bigint[]} */ x, /** @type {bigint[]} */ y) => fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]), times = (/** @type {bigint[]} */ x, /** @type {bigint[]} */ y) => fr(x[0] * y[0], x[1] * y[1]), I = [...Array(N + 1).keys()], O = fr(0n);
  const mul = (/** @type {bigint[][]} */ A, /** @type {bigint[][]} */ B) => I.map((n) => I.slice(0, n + 1).reduce((s, k) => add(s, times(A[k], B[n - k])), O)), inv = (/** @type {bigint[][]} */ A) => { const C = [fr(1n)]; for (let n = 1; n <= N; n++) C.push(times(fr(-1n), I.slice(1, n + 1).reduce((s, k) => add(s, times(A[k], C[n - k])), O))); return C; };
  const f = (/** @type {number} */ n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; }, w0 = I.map((n) => fr(f(5 * n) / f(n) ** 5n)), h = I.map((n) => { let s = O; for (let k = n + 1; k <= 5 * n; k++) s = add(s, fr(1n, BigInt(k))); return times(times(fr(5n), w0[n]), s); });
  const w = mul(h, inv(w0)), D = inv(w.map((x, i) => (i ? times(fr(BigInt(i)), x) : fr(1n)))); assert.deepEqual([w0[1], w0[2], w[1]], [[120n, 1n], [113400n, 1n], [770n, 1n]]);
  let Y = mul(mul(I.map((i) => fr(5n * 3125n ** BigInt(i))), inv(mul(w0, w0))), mul(D, mul(D, D))); const E = [fr(1n)]; for (let n = 1; n <= N; n++) E.push(times(fr(1n, BigInt(n)), I.slice(1, n + 1).reduce((s, k) => add(s, times(times(fr(BigInt(k)), w[k]), E[n - k])), O)));
  const q = [O, ...E.slice(0, N)]; let pw = I.map((i) => fr(i ? 0n : 1n)); for (const n of I) { const c = Y[n]; assert.deepEqual(c, [n ? T.coeff(n) : 5n, 1n]); Y = Y.map((r, i) => add(r, times(times(c, fr(-1n)), pw[i]))); pw = mul(pw, q); }
  // The mirror map of an elliptic curve, and the shears: 12 steps are the first ones that lead back.
  const m = 0.02, u = m / 16; assert.ok(Math.abs(Math.exp((-Math.PI * T.period(1 - m)) / T.period(m)) - (u + 8 * u ** 2 + 84 * u ** 3)) < 1e-8);
  assert.equal(T.shear('ABABAB').join(), '-1,0,0,-1'); for (let n = 1; n < 13; n++) { let back = 0; for (let i = 0; i < 1 << n; i++) if (T.shear([...Array(n).keys()].map((k) => ((i >> k) & 1 ? 'A' : 'B')).join('')).join() === '1,0,0,1') back++; assert.equal(back > 0, n === 12); }
});

test('stacks: orbits, squares modulo squares, weighted counts of elliptic curves', () => {
  const T = STACKS, R = (/** @type {number} */ n) => [...Array(n).keys()];
  // Orbit times stabilizer is 4, and the weighted number of the 16 colourings is 4.
  let sum = 0; const seen = new Set(); for (const i of R(16)) { const s = i.toString(2).padStart(4, '0'), o = new Set(T.turns(s)); assert.equal(o.size * T.fixing(s), 4); if (!T.turns(s).some((t) => seen.has(t))) sum += 1 / T.fixing(s); seen.add(s); } assert.equal(sum, 4);
  for (const a of [-9, -4, 1, 2, 8, 12, 18]) for (const c of [2, 3, 5]) assert.deepEqual(T.odd(a * c * c), T.odd(a)); assert.deepEqual(T.odd(-12), [-1, 3]);
  // The classes of elliptic curves over the field with p elements, each with the weight 1/|Aut|, add up to p.
  for (const p of [5, 7, 11, 13]) { let n = 0, total = 0; const done = new Set(); for (const a of R(p)) for (const b of R(p)) if (T.smooth(p, a, b)) { n++; const o = T.same(p, a, b); assert.equal((p - 1) % o.length, 0); if (!o.some((z) => done.has(z.join()))) total += o.length / (p - 1); done.add(`${a},${b}`); } assert.equal(n, p * p - p); assert.ok(Math.abs(total - p) < 1e-9); }
  assert.deepEqual([T.mass([2, 3, 6]), T.mass([2, 6, 6]), T.mass([1, 1, 1])], [[1, 1], [5, 6], [3, 1]]);
});

test('Hodge theory: parts of a class, products of curves, periods of a family, winding numbers', () => {
  const T = HODGE, close = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  // The form 2 Re(a dz) has the period m along 1 and n along t.
  for (const m of [-2, 0, 1]) for (const n of [-1, 0, 2]) for (const t of /** @type {[number, number][]} */ ([[0.3, 1.2], [-0.5, 0.6], [1, 2]])) { const a = T.part(m, n, t); close(2 * a[0], m); close(2 * T.times(a, t)[0], n); }
  close(T.energy(0, 0), 1); close(T.energy(0.6, -0.8), 1.5);
  // The diamond of a product: its rows are the Betti numbers of the product, by Kuenneth.
  for (const g of [0, 1, 2, 3]) for (const h of [0, 1, 2, 3]) { const n = (/** @type {number} */ p, /** @type {number} */ q) => T.product(g, h, p, q).reduce((s, [a, b]) => s + a * b, 0); assert.deepEqual([n(0, 0), n(1, 0) + n(0, 1), n(2, 0) + n(1, 1) + n(0, 2), n(2, 1) + n(1, 2), n(2, 2)], [1, 2 * g + 2 * h, 2 + 4 * g * h, 2 * g + 2 * h, 1]); assert.equal(n(2, 0), g * h); }
  assert.deepEqual([T.weights(0, 0, 2), T.weights(1, 0, 1), T.weights(1, 1, 2)], [[0, 0, 1], [0, 2, 0], [1, 2, 1]]);
  // The quotient of the periods: i for 1/2, continuous at the half turn, and larger by 2 after a full turn; its imaginary part is positive.
  close(T.period(0.5, 0)[0], 0); close(T.period(0.5, 0)[1], 1); for (const r of [0.1, 0.4, 0.7]) { const a = T.period(r, 0.5 - 1e-7), b = T.period(r, 0.5 + 1e-7); close(a[0], b[0], 1e-5); close(a[1], b[1], 1e-5); close(T.period(r, 0.5)[0], 1); close(T.period(r, 1)[0] - T.period(r, 0)[0], 2); for (let i = 0; i <= 24; i++) assert.ok(T.period(r, i / 24)[1] > 0.5); }
  assert.deepEqual([T.winding([[1, 1], [-1, 1], [-1, -1], [1, -1]]), T.winding([[-1, -1], [-1, 1], [1, 1], [1, -1]]), T.winding([[1, 1], [2, 1], [2, 2], [1, 2]]), T.winding([[1, 1], [-1, -1], [2, 0], [2, 2]])], [1, -1, 0, null]);
});

test('spectral methods: layers, main direction, Laplacian, groups, PageRank, sketches, Nyström', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  const L = svdLayers(facePicture); assert.equal(L.length, 4); near(squaredMiss(facePicture, stackLayers(L, [true, true, true, true], 7, 7)), 0); for (let k = 0; k < 4; k++) near(squaredMiss(facePicture, stackLayers(L, [0, 1, 2, 3].map((j) => j !== k), 7, 7)), L[k].s ** 2, 1e-8); { const m = svdLayers([[3, 0], [4, 5]]); near(m[0].s ** 2, 45); near(m[1].s ** 2, 5); }
  { let top = 0; for (let a = 0; a < 180; a += 0.5) { const s = spreadAt(cloudPoints, a); near(s.along + s.across, spreadAt(cloudPoints, 0).along + spreadAt(cloudPoints, 0).across); top = Math.max(top, s.along); } near(top, widestSpread(cloudPoints), 1e-3); }
  { const W = [0, 1, 2, 3, 4, 5].map((i) => [0, 1, 2, 3, 4, 5].map((j) => +twoTriangles.some((e) => i !== j && e.includes(i) && e.includes(j)))), M = laplacian(W), e = symmetricEigen(M); near(e[5].l, 0); near(e[4].l, (5 - Math.sqrt(17)) / 2); const f = [2, 2, 1, -1, -2, -2]; near(graphEnergy(twoTriangles, f), f.reduce((s, x, i) => s + x * M[i].reduce((t, y, j) => t + y * f[j], 0), 0)); near(graphEnergy(twoTriangles, f), 8); }
  assert.ok(spectralSplit(ringCloud, 0.5).side.every((v, i) => v === i < 5)); assert.ok(spectralSplit(ringCloud, 1.2).side.some((v, i) => v !== i < 5));
  { const r = pageRanks([...webLinks, [3]], 0.85); near(r.reduce((a, b) => a + b, 0), 1); near(r[4], 0.15 / 5 + 0.85 * (r[2] / 2 + r[3])); assert.ok(r.every((x, i) => i === 4 || x < r[4])); near(pageRanks([[1], [1]], 0.85)[0], 0.075); }
  for (const k in fallLists) for (let l = 1; l < 9; l++) for (let s = 1; s < 6; s++) assert.ok(randomSketch(fallLists[k], l, s) >= fallLists[k].slice(l).reduce((t, x) => t + x * x, 0) - 1e-9);
  near(leftOver([1], 2), 1 - Math.exp(-1)); near(leftOver([1, 3], 3), 0); near(leftOver([], 2), 1); for (const x of lineSpots) assert.ok(leftOver([0, 5.4, 6.3], x) <= leftOver([0, 5.4], x) + 1e-12);
});

test('molecular biology: alignments, search, hidden states, trees, mutations, folding, couplings', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  const paths = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {string[]} */ (i || j ? [...(i && j ? paths(i - 1, j - 1).map((p) => p + 'b') : []), ...(i ? paths(i - 1, j).map((p) => p + 'x') : []), ...(j ? paths(i, j - 1).map((p) => p + 'y') : [])] : ['']); const all = paths(5, 5); assert.equal(all.length, 1683); assert.equal(paths(2, 2).length, 13);
  for (const g of [0.5, 1, 3.5, 4]) near(alignScores(wordX, wordY, g)[5][5], Math.max(...all.map((p) => followPath(p, g).s)));
  for (const w of ['ATTA', 'CAG', 'GATTA', 'A', 'TTT']) { let r = [0, geneText.length]; for (const c of [...w].reverse()) r = stepBack(r[0], r[1], c); assert.equal(r[1] - r[0], [...geneText].filter((_, i) => geneText.startsWith(w, i)).length); }
  for (const a of [0.5, 0.7, 0.9]) { const w = geneRow.slice(0, 10), top = jointLog(w, a, bestStates(w, a)); for (let m = 0; m < 1024; m++) assert.ok(jointLog(w, a, [...w].map((_, i) => (m >> i) & 1)) <= top + 1e-9); }
  near(otherLetter(1e9), 0.25); { let s = 0; for (let m = 0; m < 256; m++) s += leafChance([m & 3, (m >> 2) & 3, (m >> 4) & 3, m >> 6], 0.2); near(s, 1); } assert.ok(leafChance([0, 0, 1, 1], 0.2) > leafChance([0, 1, 0, 1], 0.2)); near(leafChance([0, 0, 0, 1], 0.5), leafChance([0, 1, 0, 0], 0.5));
  near(mutationEstimates([1, 0, 0, 0, 0, 1, 0, 0]).p, 1); near(mutationEstimates([1, 1, 1, 0, 0, 0, 0, 0]).w, 36 / 25); assert.equal(mostPairs(rnaStrand), 3); assert.equal(mostPairs('GAAAAC'), 1);
  { const [a, b, c] = [0.4, 0.6, -0.2].map(Math.tanh); near(signMeans(0.4, 0.6, -0.2)[2], (c + a * b) / (1 + a * b * c)); near(signMeans(1, 1, 0)[2], Math.tanh(1) ** 2); }
});

test('deep learning: broken lines, regions, folds, the tangent model, a valley, double descent, nearest solutions', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  near(brokenLine([[0, 1], [0.5, 2], [1, 0]], 0.75), 1); { const z = /** @type {[number, number][]} */ ([0, 0.25, 0.5, 0.75, 1].map((x) => [x, targetWave(x)])); assert.ok(lineGap(z) <= (10 * 0.0625) / 8 && lineGap(z) > 0.03); }
  for (const t of [[45, 210, 330], [90, 210, 330], [15, 45, 200]]) { const P = planePieces(t); assert.ok(P.length <= 7); near(P.reduce((s, { q }) => s + Math.abs(q.reduce((u, a, i) => { const b = q[(i + 1) % q.length]; return u + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2, 0), 36, 0.05); for (const { m, q } of P) { const c = /** @type {[number, number]} */ ([q.reduce((s, z) => s + z[0], 0) / q.length, q.reduce((s, z) => s + z[1], 0) / q.length]); for (let i = 0; i < 3; i++) assert.equal(unitValue(t, i, c) > 0, !!((m >> i) & 1)); near(netOutput(t, c), [0, 1, 2].reduce((s, i) => s + ((m >> i) & 1 ? unitValue(t, i, c) : 0), -1)); } }
  for (let n = 1; n < 6; n++) { const f = (/** @type {number} */ x) => { for (let i = 0; i < n; i++) x = oneFold(x); return x; }; for (const c of [0, 0.3, 1]) { const h = foldHits(n, c); assert.equal(h.length, c === 0 ? 2 ** (n - 1) + 1 : c === 1 ? 2 ** (n - 1) : 2 ** n); h.forEach((x) => near(f(x), c, 1e-6)); } }
  { const y = [0.8, -0.6, 0.5], r = trainWide(256, y, 1); [-1, 0, 1].forEach((x, i) => { near(r.net(x), y[i], 2e-3); near(r.line(x), y[i], 1e-6); }); assert.ok(r.moved < trainWide(16, y, 1).moved / 2); near(solveSmall([[2, 1], [1, 3]], [3, 5])[1], 1.4); }
  { const e = downhill([1.5, -1.5], 0.05).end; assert.ok(e && Math.hypot(...e) < 1e-6); for (const z of /** @type {[number, number][]} */ ([[2, 0.25], [-1, 0.5], [-2, 1.5]])) { const q = downhill(z, 0.05).end; assert.ok(q); near(q[0] * q[1], 1, 1e-6); } }
  // Double descent against a simulation, with all features equally important.
  { let x = 7; const u = () => ((x = (x * 48271) % 2147483647) / 2147483647), g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), b = Math.sqrt(1 / 60); for (const p of [8, 45]) { let s = 0; const N = 300; for (let k = 0; k < N; k++) { const X = Array.from({ length: 20 }, () => Array.from({ length: p }, g)), y = X.map((r) => r.reduce((t, v) => t + b * v, 0) + Math.sqrt(0.5 + 1 - p / 60) * g()), dot = (/** @type {number[]} */ v, /** @type {number[]} */ w) => v.reduce((t, a, i) => t + a * w[i], 0); let w; if (p < 20) { const C = X[0].map((_, i) => X.map((r) => r[i])); w = solveSmall(C.map((v) => C.map((z) => dot(v, z))), C.map((v) => dot(v, y))); } else { const c = solveSmall(X.map((v) => X.map((z) => dot(v, z))), y); w = X[0].map((_, i) => X.reduce((t, r, j) => t + c[j] * r[i], 0)); } s += w.reduce((t, v) => t + (v - b) ** 2, 0) + 0.5 + 1 - p / 60; } near(s / N, newError(p, 'same', 0.5), 0.12); } }
  near(signalShare(60, 'first'), 1); near(innerError(10, 'same', 0.5), 0.5 * (1.5 - 1 / 6)); assert.deepEqual(nearestSolution([0, 0]), [1, 2]); near(nearestSolution([4, -2])[0], 5); assert.ok(clipConvex([[0, 0], [1, 0], [1, 1], [0, 1]], (z) => z[0] - 0.5).every((z) => z[0] >= 0.5));
});

test('information geometry: scores, rulers, shortest paths, divergences, downhill walks, tangents, right angles', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), B = /** @type {[number, number]} */ ([0.5, 1.25]), e = 1e-5;
  // The score is the derivative of the logarithm of the density, and its mean is 0.
  near(bellScore(B, 2)[0], (Math.log(bellDensity([0.5 + e, 1.25], 2)) - Math.log(bellDensity([0.5 - e, 1.25], 2))) / (2 * e), 1e-6); near(bellScore(B, 2)[1], (Math.log(bellDensity([0.5, 1.25 + e], 2)) - Math.log(bellDensity([0.5, 1.25 - e], 2))) / (2 * e), 1e-6);
  for (const i of [0, 1]) { let s = 0, g = 0; for (let x = -15; x < 16; x += 0.01) { s += 0.01 * bellDensity(B, x) * bellScore(B, x)[i]; g += 0.01 * bellDensity(B, x) * bellScore(B, x)[i] ** 2; } near(s, 0, 1e-6); near(g, (i + 1) / 1.25 ** 2, 1e-6); }
  near(coinDistance(0.5, 0.5 + e), 2 * e, 1e-9); near(coinDistance(0.1, 0.1 + e) / e, 1 / 0.3, 1e-3); near(fisherAngle(1), Math.PI); near(logisticFisher(logOdds(0.3)), 0.3);
  // The length of a path is the sum of its small steps; the shortest one has the distance as its length.
  const long = (/** @type {[number, number][]} */ p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], Math.SQRT2 * (p[i][1] - p[i - 1][1])) / ((p[i][1] + p[i - 1][1]) / 2); return s; };
  for (const [a, b] of /** @type {[[number, number], [number, number]][]} */ ([[[-2, 0.5], [1.5, 1]], [[1, 2], [-3, 0.75]], [[0, 1], [0, 2]], [[-1, 1], [2, 1]]])) { const { path, top } = shortestBells(a, b); if (path.length > 2) { near(long(path), bellDistance(a, b), 0.02); near(Math.max(...path.map((z) => z[1])), top, 0.01); } near(path[0][0], a[0], 1e-9); near(path.at(-1)?.[1] ?? 0, b[1], 1e-9); near(straightBells(a, b), long(Array.from({ length: 2001 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 2000, a[1] + ((b[1] - a[1]) * i) / 2000])), 1e-5); assert.ok(straightBells(a, b) >= bellDistance(a, b) - 1e-9); }
  // The divergence: near p half of the squared length, and the gap above the tangent.
  near(coinDivergence(0.3, 0.301), coinDistance(0.3, 0.301) ** 2 / 2, 1e-8); near(coinDivergence(0.3, 0.7), coinDivergence(0.7, 0.3)); near(gapAbove(logOdds(0.2), logOdds(0.6)), coinDivergence(0.2, 0.6)); near((coinPsi(1 + e) - coinPsi(1 - e)) / (2 * e), logisticFisher(1), 1e-8);
  // The natural walk: the mean and the mean of the square go straight to those of the data. The others end at the best curve, too.
  { const z = /** @type {[number, number]} */ (downhillFlow([-2, 0.5], 'natural', 1).at(-1)); near(z[0], -2 * Math.exp(-1), 1e-3); near(z[0] ** 2 + z[1] ** 2, 1 + 3.25 * Math.exp(-1), 1e-3); for (const k of ['s', 'ln', 'inv']) { const p = downhillFlow([1, 1.5], k, 6), w = p.map(bellLoss); assert.ok(w.every((v, i) => !i || v <= w[i - 1] + 1e-9)); assert.ok(w[w.length - 1] < 0.02); } }
  // Pythagoras: equal exactly if the means are equal.
  for (const r of [0.2, 0.55, 0.9]) near(shareCost([0.4, 0.1], twoTosses(0.4)) + shareCost(twoTosses(0.4), twoTosses(r)), shareCost([0.4, 0.1], twoTosses(r))); assert.ok(Math.abs(shareCost([0.4, 0.1], twoTosses(0.5)) + shareCost(twoTosses(0.5), twoTosses(0.9)) - shareCost([0.4, 0.1], twoTosses(0.9))) > 0.05); near(headShares([0.4, 0.1]).reduce((a, b) => a + b, 0), 1); near(headShares(twoTosses(0.3))[2], 0.09);
});

test('diffusion models: scores, walkers, melting data, the way back, best guesses, the flow without noise', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), e = 1e-5;
  for (const x of [-3, -0.4, 1.1]) near(mixScore(TWO_PEAKS, x), (Math.log(mixDensity(TWO_PEAKS, x + e)) - Math.log(mixDensity(TWO_PEAKS, x - e))) / (2 * e), 1e-4); near(mixScore([[1, 3, 4]], 7), -1);
  // The densities on the way to noise solve the equation of Fokker and Planck.
  { const p = (/** @type {number} */ x, /** @type {number} */ t) => mixDensity(melted(TWO_PEAKS, t), x), h = 1e-3; for (const [x, t] of [[0.3, 0.4], [-1, 0.9]]) near((p(x, t + h) - p(x, t - h)) / (2 * h), ((x + h) * p(x + h, t) - (x - h) * p(x - h, t)) / (2 * h) + (p(x + h, t) - 2 * p(x, t) + p(x - h, t)) / h ** 2, 1e-3); }
  { const m = (/** @type {number} */ t) => mixPeaks(melted([[0.5, -2, 1e-6], [0.5, 2, 1e-6]], t)); assert.equal(m(0.79), 2); assert.equal(m(0.82), 1); }
  // The right pushes lead to the density, pushes that are too strong do not, and without pushes nobody leaves.
  { const mid = (/** @type {number[]} */ z) => z.filter((v) => Math.abs(v) < 0.5).length / z.length, W = [0, 1, 2].map((k) => langevinWalkers(k)); assert.equal(W[1].length, WALK_TIMES.length); assert.ok(W[0].at(-1)?.every((v) => v < 0)); assert.ok(shareGap(W[1].at(-1) ?? [], TWINS) < 0.08); assert.ok(mid(W[2][6]) > 0.09); }
  // The way back: the score twice with noise, 1 + k times in general.
  { const z = bellStarts(1000, 12); for (const [c, k, ok] of /** @type {[number, number, boolean][]} */ ([[2, 1, true], [1, 0, true], [3, 2, true], [1, 1, false], [3, 1, false], [2, 0, false]])) assert.equal(shareGap(wayBack(z, c, k, 2).end, TWO_PEAKS) < 0.06, ok, `${c}, ${k}`); const r = wayBack([-2, -0.5, -0.4, 0.1, 2], 1, 0, 1).end; assert.ok(r.every((v, i) => !i || v > r[i - 1])); }
  // The best guess is the mean of the clean values with their chances.
  for (const [x, s] of [[1.4, 0.6], [0.2, 2]]) { const w = CLEAN.map((c) => Math.exp(-((x - c) ** 2) / (2 * s * s))); near(bestGuess(x, s), CLEAN.reduce((t, c, i) => t + c * w[i], 0) / w.reduce((a, b) => a + b, 0)); }
});

test('causal inference: machines, slopes, mixtures, open paths, the front door, types, studies', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), mean = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0) / v.length, cov = (/** @type {number[][]} */ P, i = 0, j = 1) => mean(P.map((p) => p[i] * p[j])) - mean(P.map((p) => p[i])) * mean(P.map((p) => p[j]));
  { const P = lookAtCause(20000); near(cov(P), 0.6, 0.03); near(cov(P, 1, 1), 1, 0.05); const m = (/** @type {string} */ k, /** @type {string} */ e, /** @type {number} */ i) => mean(P.map((p) => actOn(p, k, e, 2)[i])); near(m('xy', 'x', 1), 1.2, 0.03); near(m('yx', 'x', 1), 0, 0.03); near(m('z', 'y', 0), 0, 0.03); near(m('yx', 'y', 0), 1.2, 0.03); assert.deepEqual(actOn([1, 2], 'z', 'look', 5), [1, 2]); }
  { const P = mixedCloud(20000, 0.8, -1); near(cov(P) / cov(P, 0, 0), TRUE_SLOPE - 0.8, 0.03); }
  near(withDrug(0.8), 0.66); near(withoutDrug(0.2), 0.72); near(withDrug(0.4), withoutDrug(0.05));
  { const B = doorPaths().filter((p) => p.back), n = (/** @type {string} */ h) => B.filter((p) => pathOpen(p.dots, h)).length; assert.equal(B.length, 4); assert.deepEqual(['', 'A', 'B', 'C', 'M', 'AC', 'BC', 'AB'].map(n), [3, 2, 2, 1, 4, 0, 0, 1]); }
  // The front door by regression on simulated data: the slope of m on x times the slope of y on m for fixed x.
  { let x = 9; const u = () => ((x = (x * 48271) % 2147483647) / 2147483647), g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), c = 0.7, P = Array.from({ length: 40000 }, () => { const h = g(), a = 0.8 * h + 0.6 * g(), m = 0.8 * a + 0.6 * g(); return [a, m, 0.5 * m + c * h + 0.3 * g()]; }), v = (/** @type {number} */ i, /** @type {number} */ j) => cov(P, i, j), s = threeSlopes(c, 0); near(v(0, 2) / v(0, 0), s.seen, 0.03); near((v(0, 1) / v(0, 0)) * ((v(1, 2) * v(0, 0) - v(0, 2) * v(0, 1)) / (v(1, 1) * v(0, 0) - v(0, 1) ** 2)), s.front, 0.03); near(s.front, s.truth); }
  for (const r of [0, 10, 30]) { const t = fourTypes(r); assert.equal(t.always + t.helped, 70); assert.equal(t.always + t.harmed, 50); assert.equal(t.always + t.helped + t.harmed + t.never, 100); }
  { const a = fortyStudies(3200, false), b = fortyStudies(3200, true); near(mean(a.map((r) => r[0])), -0.06, 0.02); near(mean(a.map((r) => r[1])), 0.15, 0.02); near(mean(b.map((r) => r[0])), 0.15, 0.02); }
});

test('topological data analysis: discs, cycles, bars, stability, ranks, Mapper', () => {
  const near = (/** @type {number} */ a, /** @type {number} */ b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), dim = (/** @type {any[]} */ B, /** @type {number} */ d) => B.filter((x) => x.dim === d && x.d - x.b > 1e-9);
  near(discsMeet([0, 0], [2, 0], [1, Math.sqrt(3)]), 2 / Math.sqrt(3)); near(discsMeet([0, 0], [4, 0], [1, 0.5]), 2);
  /** @type {[number, number][]} */ const square = [[0, 0], [2, 0], [2, 2], [0, 2]]; { const B = dim(barsOf(growingCells(square, 'pairs')), 1); assert.equal(B.length, 1); near(B[0].b, 1); near(B[0].d, Math.SQRT2); }
  { const a = dim(barsOf(growingCells(CROOKED, 'discs')), 1)[0], b = dim(barsOf(growingCells(CROOKED, 'pairs')), 1)[0]; near(a.b, b.b); assert.ok(b.d < a.d && a.d <= (2 / Math.sqrt(3)) * b.d + 1e-9); }
  assert.deepEqual(looseEnds(['AB', 'BC']), ['A', 'C']); assert.equal(filledBy(['DE', 'EF', 'DF']), null); assert.equal(filledBy(['AB', 'BC', 'AC']), null); assert.deepEqual(filledBy(['AB', 'BE', 'DE', 'AD']), ['ADE', 'ABE']); assert.equal(RING_NET.edges.length, 12);
  assert.deepEqual(dim(stepBars(['AB', 'BC', 'AC', 'CD', 'AD', 'ABC']), 1), [{ dim: 1, b: 3, d: 6 }, { dim: 1, b: 5, d: Infinity }]);
  { const bar = (/** @type {number} */ b, /** @type {number} */ d) => ({ dim: 1, b, d }); near(barDistance([bar(1, 4)], [bar(1.5, 3.8)]), 0.5); near(barDistance([bar(1, 4), bar(2, 2.6)], [bar(1.2, 4.1)]), 0.3); }
  { let s = 5; const u = () => ((s = (s * 48271) % 2147483647) / 2147483647) - 0.5, old = barsOf(growingCells(SIX, 'pairs')); for (let i = 0; i < 60; i++) { const v = SIX.map(() => [u(), u()]), B = barsOf(growingCells(SIX.map((p, k) => [p[0] + v[k][0], p[1] + v[k][1]]), 'pairs')), m = Math.max(...v.map(([a, b]) => Math.hypot(a, b))); for (const d of [0, 1]) assert.ok(barDistance(old.filter((x) => x.dim === d), B.filter((x) => x.dim === d)) <= m + 1e-9); } }
  { const R = runsOf(['1110', '0111', '0100']); assert.deepEqual(R, [[1, 3], [2, 4], [2, 2]]); assert.equal(rankOf(R, 2, 2), 3); assert.equal(rankOf(R, 2, 3), 2); assert.equal(rankOf(R, 1, 4), 0); }
  { const g = (/** @type {string} */ k, /** @type {number} */ n, /** @type {number} */ p) => mapperGraph(LOLLY, VIEWS[k], n, p, 1); assert.equal(g('up', 4, 0.2).loops, 1); assert.equal(g('centre', 4, 0.4).loops, 0); assert.equal(g('centre', 4, 0.4).pieces, 1); assert.equal(g('up', 6, 0).edges.length, 0); }
  assert.deepEqual([0, 1, 2, 3].map((k) => crowded(DIRTY, k).length), [19, 16, 16, 2]);
});

test('Modularity and Fermat: exponents, point counts against a product, dimensions of cusp forms', () => {
  const T = FREY;
  // 49 + 32 = 81 has the conductor 42; the exponents are those of (abc)^2 / 2^8.
  assert.deepEqual(T.curve(49, 32), [[2, 2], [3, 8], [7, 4]]); assert.equal(T.conductor(T.curve(49, 32)), 42); assert.equal(T.conductor(T.curve(7, 32)), 546); assert.equal(T.conductor(T.curve(243, 16)), 777);
  // The curve of conductor 11: p + 1 minus its points is the coefficient of the product, and 5 divides the number of points.
  const c = T.product(48); for (const p of [2, 3, 5, 7, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]) { const n = T.points(p).length + 1; assert.equal(p + 1 - n, c[p], `p = ${p}`); assert.equal(n % 5, 0); }
  // The genus of X_0(N) for square-free N, from the tables.
  for (const [P, g] of /** @type {[number[], number][]} */ ([[[], 0], [[2], 0], [[3], 0], [[5], 0], [[7], 0], [[2, 3], 0], [[2, 5], 0], [[13], 0], [[11], 1], [[2, 7], 1], [[3, 5], 1], [[17], 1], [[19], 1], [[3, 7], 1], [[2, 11], 2], [[23], 2], [[2, 13], 2], [[37], 2], [[2, 3, 5], 3], [[2, 3, 7], 5]])) assert.equal(T.forms(P), g, `level ${P.join('·')}`);
});

test('Continued fractions: expansions, best approximations, periods, Pell, Markoff', () => {
  const T = FRACTION;
  assert.deepEqual(T.quotients(16, 11), [1, 2, 5]); assert.deepEqual(T.quotients(10, 7), [1, 2, 3]); assert.deepEqual(T.convergents([3, 7, 15, 1]), [[3, 1], [22, 7], [333, 106], [355, 113]]);
  // The nearest point up to each border is a convergent.
  for (let k = 0; k <= 60; k++) for (let n = 1; n <= 14; n++) { const [q, p] = T.nearest(k, 60, n); assert.ok(T.convergents(T.quotients(k, 60)).some((z) => z[0] === p && z[1] === q), `${k}/60 up to ${n}`); }
  // The formula for q^2 times the error against the definition, for sqrt 3 = 1 + [0; 1, 2, 1, 2, ...].
  const x = 1 + Math.sqrt(3), C = T.convergents([2, 1, 2, 1, 2, 1]); T.quality(2, 1, 6).forEach((v, i) => assert.ok(Math.abs(v - C[i][1] ** 2 * Math.abs(x - C[i][0] / C[i][1])) < 1e-7));
  // The last number of a period is twice the whole part, the part before it is symmetric, and the convergent solves x^2 - D y^2 = (-1)^length.
  for (let D = 2; D <= 99; D++) if (Math.sqrt(D) % 1) { const { first, period } = T.root(D), [a, b] = T.pell(D); assert.equal(period.at(-1), 2 * first); assert.deepEqual(period.slice(0, -1), period.slice(0, -1).reverse()); assert.equal(BigInt(a) ** 2n - BigInt(D) * BigInt(b) ** 2n, period.length % 2 ? -1n : 1n); }
  assert.deepEqual(T.pell(61), [29718, 3805]);
  // Jumps keep the equation; no number is divisible by 3.
  let L = [[1, 1, 1]]; for (let n = 0; n < 5; n++) L = L.flatMap((t) => [0, 1, 2].map((i) => T.jump(t, i))); for (const [a, b, c] of L) { assert.equal(a * a + b * b + c * c, 3 * a * b * c); assert.ok(a % 3 && b % 3 && c % 3); }
  assert.ok(Math.abs(T.constant(5) - Math.sqrt(221) / 5) < 1e-12);
  // A drag of the slope reaches each k/60: the snap of the pointer is finer than one step of k.
  const drawn = record(T.FIGURES.slope.draw), top = () => /** @type {any} */ (drawn.handles.get('s')); for (let i = 0; i < 80; i++) top().by([0, -1]);
  const places = [[...top().z]]; for (let k = 1; k <= 60; k++) { top().by([0, 1]); places.push([...top().z]); } assert.equal(new Set(places.map(String)).size, 61);
  for (let i = 0; i <= 60; i++) { const k = (37 * i) % 61; top().go(places[k]); assert.deepEqual([...top().z], places[k], `slope ${k}/60`); }
});

test('Operator algebras: norms, powers, projections, commutants, balls in groups', () => {
  const T = OPERATOR, near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} is not ${y}`);
  // The norm against the largest length of a v for many v, and the C*-identity.
  for (const a of [[2, 1, 0, 1], [0, 3, 0, 0], [1, -2, 0.5, 1.5]]) { let m = 0; for (let i = 0; i < 20000; i++) { const t = (Math.PI * i) / 20000, c = Math.cos(t), s = Math.sin(t); m = Math.max(m, Math.hypot(a[0] * c + a[1] * s, a[2] * c + a[3] * s)); } near(T.norm(a), m, 1e-6); near(T.norm(T.mul(T.star(a), a)), T.norm(a) ** 2); }
  // Norms of powers tend to the spectral radius from above.
  for (const n of [1, 5, 12]) assert.ok(T.rootNorm([1, 3, 0, 0.5], n) >= 1); near(T.rootNorm([1, 3, 0, 0.5], 400), 1, 0.01);
  const p = T.projection(0), q = T.projection(60); near(T.norm(T.mul(p, q)), 0.5); T.mul(q, q).forEach((v, i) => near(v, q[i]));
  assert.equal(T.commutant([1, 1, 2, 3]).flat().filter(Boolean).length, 6);
  // The balls against a count of reduced words and grid points.
  for (const n of [1, 2, 4]) { let inside = 0, next = 0; for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { const d = Math.abs(x) + Math.abs(y); if (d <= n) inside++; if (d === n + 1) next++; } assert.deepEqual(T.ball('S', n), [inside, next]); let words = [['']], total = 1; for (let k = 1; k <= n + 1; k++) { const w = words[k - 1].flatMap((u) => [...'aAbB'].filter((c) => !u || u.at(-1) !== (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())).map((c) => u + c)); words.push(w); if (k <= n) total += w.length; } assert.deepEqual(T.ball('F', n), [total, words[n + 1].length]); }
  assert.deepEqual(T.ball('Z', 3), [7, 2]);
});

test('Functor of points: solutions in rings, projective lines, twists', () => {
  const T = PROBE, count = (n, f) => { let c = 0; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (f(x, y) % n === 0) c++; return c; };
  // Points with xy = 1 are the units; a map of rings sends points to points.
  for (const n of [2, 6, 7, 12]) { assert.equal(T.points('h', n).length, count(n, (x, y) => x * y + n - 1)); assert.equal(T.points('c', n).length, count(n, (x, y) => x * x + y * y + n - 1)); }
  const down = new Set(T.points('k', 4).map(String)); for (const [x, y] of T.points('k', 12)) assert.ok(down.has(String([x % 4, y % 4])));
  // One solution of x = 0, p solutions of x^2 = 0 in the dual numbers.
  for (const p of [3, 5, 7]) { assert.equal(T.doubled(1, p).length, 1); assert.equal(T.doubled(2, p).length, p); }
  // n times the product of 1 + 1/p, and classes without a common pair.
  for (const [n, c] of [[2, 3], [6, 12], [8, 12], [9, 12], [12, 24], [13, 14]]) { const all = T.projective(n); assert.equal(all.length, c); assert.equal(new Set(all.flat().map(String)).size, all.flat().length); }
  // A curve and its twist have 2p + 2 points together.
  for (const [p, d] of [[5, 2], [7, 3], [11, 2]]) for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) assert.equal(T.curve(a, b, 1, p).length + T.curve(a, b, d, p).length, 2 * p);
  // Polynomials respect 6 -> 3, the rule 1/x or 0 does not.
  for (const k of 'sp') for (let x = 0; x < 6; x++) assert.equal(T.rule(k, x, 6) % 3, T.rule(k, x % 3, 3)); assert.notEqual(T.rule('i', 2, 6) % 3, T.rule('i', 2, 3));
});

test('Differential geometry: total turns, maps, geodesics, triangles, total curvature', () => {
  const B = BEND, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`), sum = (a) => a.reduce((x, y) => x + y, 0);
  near(B.bend(B.curve('e', 0)), 3 / 1.8 ** 2); near(B.bend(B.curve('w', 0)), 0); assert.ok(B.bend(B.curve('w', 1)) < 0);
  assert.deepEqual([0, 0.75, 2.25, 3].map((a) => Math.round(B.turned('l', a, 2 * Math.PI))), [360, 360, 720, 720]); near(B.turned('e', 0, 2 * Math.PI), 0, 0.01);
  // Two points at 60 degrees north, 120 degrees apart: the straight way in the map takes 60 degrees, the shortest one is a great circle.
  near(B.mapped([-60, 60], [60, 60]), 60); near(Math.sin((B.apart(B.globe([-60, 60]), B.globe([60, 60])) * Math.PI) / 360), Math.sqrt(3) / 4);
  // Paper that is bent keeps its lengths: a short path on it is as long as its image in space.
  for (const c of [0.1, 0.5, Math.PI / 4]) { const h = 1e-5, a = B.paper(c, [1, 0.5]), b = B.paper(c, [1 + 0.6 * h, 0.5 + 0.8 * h]); near(Math.hypot(...a.map((x, i) => x - b[i])) / h, 1, 1e-4); }
  // On the sphere the readout says "back at the start" exactly where the end of the path meets the start, for each start angle.
  const spot = ([u, v]) => [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)]; for (let n = 1; n <= 24; n++) for (const a of [0, 0.5, 1.2]) { const g = B.geodesic('s', a, (n * Math.PI) / 6), [x, y] = [spot(g[0]), spot(g[g.length - 1])], d = Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); assert.equal(d < 1e-3, B.complete(n)); assert.equal(d > 2 - 1e-6, B.around(n) === 'at the opposite point'); }
  // The law of Clairaut along a geodesic of the ring: only steep paths reach the inner circle.
  const reach = (deg) => B.geodesic('t', (deg * Math.PI) / 180, 4 * Math.PI).some((q) => Math.abs(q[1]) >= Math.PI - 1e-3); assert.deepEqual([45, 67.5, 75, 90].map(reach), [false, false, true, true]);
  // The sum of the angles minus 180 degrees is the area.
  const up = ([x, y]) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]; for (const z of [[[0, 0], [1, 0], [0, 1]], [[-0.4, -0.4], [0.4, -0.4], [0, 0.6]], [[0.6, -0.8], [0.4, 0.8], [-0.8, 0.6]]]) near(sum(B.angles(z.map(up))) - 180, B.area(z.map(up)), 1e-4);
  for (const s of [[50, 70, 70, 70, 50], [80, 10, 80, 10, 80], [10, 20, 30, 40, 50]]) near(sum(B.share(s, 40)), 720);
  // The straight path in the half plane is never shorter than the half circle.
  for (let x = 0; x <= 10; x++) for (let y = 1; y <= 8; y++) for (let v = 1; v <= 8; v++) if (x || y !== v) assert.ok(B.direct([0, y], [x, v]) >= B.halfway([0, y], [x, v]) - 1e-9); near(B.halfway([0, 1], [0, Math.E ** 2]), 2);
});

test('Heyting algebras: open sets, worlds, times, rooms', () => {
  const T = TRUTH, sub = (u, v) => u.every((x, i) => !x || v[i]), meet = (u, v) => u.map((x, i) => x && v[i]);
  // The implication is the largest open set W with W and U inside V, for all pairs of intervals.
  const sets = []; for (let a = 0; a <= 10; a += 2) for (let b = a; b <= 10; b += 2) sets.push(T.opens([[a, b]]));
  for (const u of sets) for (const v of sets) { const i = T.arrow(u, v); assert.ok(sub(meet(i, u), v)); for (const w of sets) assert.equal(sub(w, i), sub(meet(w, u), v)); assert.deepEqual(T.not(T.not(T.not(u))), T.not(u)); }
  // Two touching intervals: the double negation adds the common point.
  const u = T.opens([[2, 5], [5, 8]]); assert.deepEqual(T.not(T.not(u)), T.opens([[2, 8]])); assert.deepEqual(T.not(T.not(u, true), true), u);
  // Which formulas can fail in the lowest world.
  const fails = (g, k) => { const up = T.FRAMES[g], n = up.length, ups = Array.from({ length: 2 ** n }, (_, m) => up.map((_, i) => Boolean(m & (1 << i)))).filter((s) => up.every((w, i) => !s[i] || w.every((x) => s[x]))); return ups.some((p) => ups.some((q) => !T.holds(g, k, p, q)[0])); };
  assert.deepEqual(['c', 'v', 'd'].map((g) => ['m', 'd', 'l', 'w'].map((k) => fails(g, k))), [[true, true, false, false], [true, true, true, true], [true, true, true, false]]);
  for (let p = 0; p <= 4; p++) for (let q = 0; q <= 4; q++) for (let r = 0; r <= 4; r++) assert.equal(r >= T.later(p, q), Math.max(r, p) >= q);
  // Signs of a function that is linear between the heights.
  assert.deepEqual(T.where([1, -1, 0, 0, 2], (s) => s === 0), [[4, 6]]); assert.deepEqual(T.where([1, -1, 0, 0, 2], (s) => s > 0), [[0, 1], [6, 8]]); assert.deepEqual(T.where([-1, 0, -1, -2, -1], (s) => s <= 0), [[0, 8]]);
  const three = (u) => T.rooms(T.rooms(T.rooms(u))); for (let m = 0; m < 16; m++) { const u = Array.from({ length: 9 }, (_, i) => i < 4 && Boolean(m & (1 << i))); assert.deepEqual(three(u), T.rooms(u)); }
  assert.deepEqual([T.borders(0, 4), T.borders(1, 3), T.borders(2, 9)], [[], [1, 3], [2]]);
  // Ends that lie on each other can be separated again: an end that is moved past others takes them along.
  for (const [k, n] of [['line', 4], ['arrow', 2], ['choice', 2]]) for (const way of [1, -1]) { const drawn = record(T.FIGURES[k].draw), keys = [...drawn.handles.keys()].filter((q) => q.startsWith('U')), at = (q) => /** @type {any} */ (drawn.handles.get(q)); assert.equal(keys.length, n, k); for (let i = 0; i < 40; i++) for (const q of keys) at(q).by([way, 0]); const edge = at(keys[0]).z[0]; assert.ok(keys.every((q) => at(q).z[0] === edge), k); for (const q of keys) { at(q).by([-way, 0]); assert.notEqual(at(q).z[0], edge, `${k} ${q}`); for (const o of keys) at(o).by([way, 0]); } }
});

test('Knot polynomials: names, colours, Jones, HOMFLY, braids, order two, Khovanov', () => {
  const T = KNOT, all = (n) => Array.from({ length: 2 ** n }, (_, s) => Array.from({ length: n }, (_, i) => (s >> i) & 1)), at = (p, t) => [...p].reduce((s, [e, c]) => s + c * t ** e, 0), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7 * (1 + Math.abs(b)), `${a} and ${b}`);
  const count = (K) => { const c = {}; for (const o of all(K.X.length)) { const n = T.name(T.jones(K, o)); c[n] = (c[n] ?? 0) + 1; } return c; };
  assert.deepEqual(count(T.CURVES.three), { 'no knot': 6, 'the right trefoil': 1, 'the left trefoil': 1 }); assert.deepEqual(count(T.CURVES.four), { 'no knot': 12, 'the figure eight': 2, 'the left trefoil': 1, 'the right trefoil': 1 });
  // Colourings by the rule: nine for a trefoil, three for the unknot and the figure eight, in every diagram.
  for (const K of Object.values(T.CURVES)) for (const o of all(K.X.length)) { const n = K.X.length, m = T.meets(K, o); let c = 0; for (let s = 0; s < 3 ** n; s++) { const x = Array.from({ length: n }, (_, i) => Math.floor(s / 3 ** i) % 3); if (m.every(([a, b, d]) => (x[b] + x[d] - 2 * x[a] + 6) % 3 === 0)) c++; } assert.equal(c, T.name(T.jones(K, o)).includes('trefoil') ? 9 : 3); }
  // The table of Khovanov gives the Jones polynomial back.
  for (const K of Object.values(T.CURVES)) for (const o of all(K.X.length)) { const H = T.khovanov(K, o), q = 1.3; near([...H].reduce((s, [k, d]) => { const [i, j] = k.split(',').map(Number); return s + (i % 2 ? -d : d) * q ** j; }, 0), (q + 1 / q) * at(T.jones(K, o), q * q)); }
  // Order two: zero for three double points, and the figure eight and the trefoil have different values.
  const F = T.CURVES.four; for (let s = 0; s < 81; s++) { const o = Array.from({ length: 4 }, (_, i) => Math.floor(s / 3 ** i) % 3); if (o.filter((x) => x === 2).length > 2) assert.equal(T.singular(F, o) + 0, 0); } assert.equal(T.singular(F, [0, 1, 0, 0]), -1); assert.equal(T.singular(F, [0, 0, 1, 0]), 1);
  // HOMFLY of two twisted strands: a = 1/t gives Jones, for the trefoils.
  const jones = (n, t) => [...T.twisted(n)].reduce((s, [k, c]) => { const [e, f] = k.split(',').map(Number); return s + c * t ** -e * (Math.sqrt(t) - 1 / Math.sqrt(t)) ** f; }, 0); near(jones(3, 1.7), 1.7 + 1.7 ** 3 - 1.7 ** 4); near(jones(-3, 1.7), 1 / 1.7 + 1.7 ** -3 - 1.7 ** -4);
  // Both sides of the third move, and the figure eight as a closed braid of three strands.
  const q = 1.7, m = T.meet, S = all(3).map((s) => s.join('')), back = (k, v) => { const u = m(q, k, v), o = {}; for (const s of new Set([...Object.keys(u), ...Object.keys(v)])) o[s] = (u[s] ?? 0) - (q - 1 / q) * (v[s] ?? 0); return o; };
  for (const s of S) { const a = m(q, 0, m(q, 1, m(q, 0, { [s]: 1 }))), b = m(q, 1, m(q, 0, m(q, 1, { [s]: 1 }))); for (const k of S) near(a[k] ?? 0, b[k] ?? 0); }
  const trace = (f) => S.reduce((x, s) => x + (f({ [s]: 1 })[s] ?? 0) * [...s].reduce((y, c) => y * (c === '1' ? q : 1 / q), 1), 0) / (q + 1 / q), t = q ** -2; near(trace((v) => back(1, m(q, 0, back(1, m(q, 0, v))))), t ** -2 - 1 / t + 1 - t + t ** 2); near(trace((v) => m(q, 1, m(q, 0, m(q, 0, m(q, 0, v))))) * q ** -8, t + t ** 3 - t ** 4);
  assert.deepEqual([T.bands(1, 1, 1), T.bands(1, 1, -3), T.bands(-3, 5, 7)], [1, -1, 0]);
});

test('Homotopy theory: degree, linked circles, exact rows, table of spheres, surfaces, loops', () => {
  const T = SPHERES, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} and ${b}`), total = (v, c) => T.hits(v, c).reduce((s, h) => s + h.sign, 0);
  // With signs, each point is met as often as the degree says.
  const V = [-1, -0.5, 0, 0.5, 1, 1.5, 2]; for (let s = 0; s < 400; s++) { const v = [0, ...Array.from({ length: 5 }, (_, i) => V[(s * (2 * i + 3) + i * i) % 7]), (s % 4) - 1]; for (const c of [0.25, 0.75]) assert.equal(total(v, c), v[6]); }
  // Two different points of the sphere have circles with the linking number 1, and the picture has two crossings.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) { if (i === 3 && !j) continue; const X = T.crossings(T.fibre(Math.PI / 4, 0), T.fibre((Math.PI * (3 + i)) / 24, (Math.PI * j) / 6)); assert.deepEqual(X.map((x) => x.sign), [1, 1], `${i} ${j}`); }
  // Exactness in the table: a group is 0 between two zeros, and the sizes of the finite groups fit.
  for (const { groups: [F, E, B] } of Object.values(T.BUNDLES)) for (let n = 1; n <= 7; n++) { if (E[n] === '0') assert.equal(B[n], F[n - 1]); if (F[n - 1] === '0') assert.equal(B[n], E[n]); }
  // The rows of the fibrations agree with the table of the spheres.
  const word = (g) => g.split('+').map((x) => (x === 'Z' || x === '0' ? x : `Z/${x}`)).join('+'); for (const [k, i, n] of [['h', 2, 2], ['h', 1, 3], ['q', 0, 3], ['q', 1, 7], ['q', 2, 4]]) for (let m = n; m <= 7 && m - n <= 6; m++) assert.equal(T.BUNDLES[k].groups[i][m], word(T.SPHERES[n - 2][m - n]), `${k} ${n} ${m}`);
  T.SPHERES.forEach((r, i) => r.forEach((g, k) => { if (i >= k) assert.equal(g, T.SPHERES[6][k]); assert.equal(g.includes('Z'), k === 0 || (i % 2 === 0 && k === i + 1)); }));
  // Classes of the maps from a surface: numbers with both triangles filled.
  const list = (k, m, R) => R.flatMap((a) => R.flatMap((b) => R.map((c) => [a, b, c]))).filter((v) => T.fits(k, v, m).every(Boolean)), W = [-2, -1, 0, 1, 2]; assert.ok(list('p', 0, W).every((v) => v[2] === 0)); assert.ok(list('k', 0, W).every((v) => v[0] === 0)); assert.deepEqual(['t', 'k', 'p'].map((k) => list(k, 2, [0, 1]).length), [4, 4, 4]); assert.ok(list('p', 2, [0, 1]).some((v) => v[2]));
  // Each loop lies on the sphere and passes through the lowest point.
  for (let s = 0; s <= 12; s++) { const q = T.loopAt((Math.PI * s) / 12); for (const p of q) near(Math.hypot(...p), 1); near(q[0][1], -1); near(Math.max(...q.map((p) => p[1])), -Math.cos((Math.PI * s) / 6)); }
});

test('Convex geometry: sums, roots of areas, numbers of polytopes, ellipses, polars, sections', () => {
  const T = BODIES, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`), S = T.SHAPES, all = Object.values(S);
  // The support function of a sum is the sum of the support functions.
  for (const A of all) for (const B of all) for (let i = 0; i < 24; i++) { const u = [Math.cos(i), Math.sin(i)], M = T.mix(A, 1, B, 0.75); near(T.support(M, u), T.support(A, u) + 0.75 * T.support(B, u)); }
  // The root of the area is concave between any two bodies, and a straight line for two squares.
  for (const A of all) for (const B of all) { const f = (t) => Math.sqrt(T.area(T.mix(A, 1 - t, B, t))); for (let i = 1; i < 10; i++) assert.ok(f(i / 10) >= (1 - i / 10) * f(0) + (i / 10) * f(1) - 1e-9); }
  near(Math.sqrt(T.area(T.mix(S.square, 0.5, S.small, 0.5))), 1.5);
  // Numbers of corners and faces.
  assert.ok(T.exists(4, 4) && T.exists(8, 6) && T.exists(12, 8) && !T.exists(4, 5) && !T.exists(6, 9)); for (let v = 4; v < 13; v++) for (let f = 4; f < 13; f++) assert.equal(T.exists(v, f), T.exists(f, v));
  // The polar of the polar is the body again, and the products of the areas lie between 8 and 9 for bodies with six corners.
  for (const [a, b] of [[[2, 0], [0, 1]], [[1, 1], [-1, 0.5]], [[1.5, 0.5], [0.5, 1.5]]]) for (const c of [[0, 1.5], [1, 1.5], [-1, 1]]) { const K = T.hull([a, b, c].flatMap((p) => [p, [-p[0], -p[1]]])), Q = T.polar(K), R = T.polar(Q); near(T.area(R), T.area(K)); const v = T.area(K) * T.area(Q); assert.ok(v > 8 - 1e-9 && v < 9 + 1e-9, String(v)); }
  // No ellipse in the square is larger than the disk.
  const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; near(T.second(Q, 1, 0), 1); near(T.second(Q, 1, 45), 1); assert.equal(T.second(Q, 1.1, 0), 0); for (let a = 0.05; a < 1.4; a += 0.05) for (let t = 0; t < 180; t += 5) assert.ok(a * T.second(Q, a, t) <= 1 + 1e-9);
  // The best section of the cube is a regular polygon with 2n sides.
  for (let n = 3; n <= 12; n++) { const X = T.section(T.plane2(n, 'b', 0)); assert.equal(X.S.length, 2 * n); near(X.ratio, 1 / Math.cos(Math.PI / (2 * n))); for (let s = 0; s < 8; s++) assert.ok(T.section(T.plane2(n, 'r', s)).ratio > X.ratio); near(T.section(T.plane2(n, 'c', 0)).ratio, Math.SQRT2); }
});

test('Variational methods: string, slide, second variation, zigzags, walls, passes, soap films', () => {
  const T = PATHS, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`);
  // The slope is the derivative of the energy, and the position in balance has the least energy.
  const g = [1, 1, 1, 1, 1], best = [-2.5, -4, -4.5, -4, -2.5]; T.slope(best, g).forEach((d) => near(d, 0)); near(T.energy(best, g), -8.75); for (let s = 0; s < 50; s++) { const u = best.map((x, i) => x + Math.sin(7 * s + 3 * i)); assert.ok(T.energy(u, g) >= -8.75); const d = T.slope(u, g); u.forEach((x, i) => { const v = [...u], w = [...u]; v[i] += 1e-4; w[i] -= 1e-4; near((T.energy(v, g) - T.energy(w, g)) / 2e-4, d[i], 1e-6); }); }
  // A fine polygon on the cycloid needs the time 1, and no polygon of the figure is faster.
  const C = Array.from({ length: 2001 }, (_, i) => { const t = (Math.PI * i) / 2000; return [t - Math.sin(t), 1 - Math.cos(t)]; }); near(T.slide(C), 1, 1e-6); for (let s = 0; s < 400; s++) { const k = [0, 1, 2, 3, 4].map((i) => 1 + ((s * (i + 3) * 7 + i * i) % 27)); assert.ok(T.slide([[0, 0], ...k.map((v, i) => [(Math.PI * (i + 1)) / 6, v / 10]), [Math.PI, 2]]) > 1); }
  // The factors of the action agree with the integral.
  for (const l of [0.5, 1.25, 2.5]) { const L = l * Math.PI, F = T.factors(l); [1, 2].forEach((k) => { let s = 0; for (let i = 0; i < 4000; i++) { const t = (k * Math.PI * (i + 0.5)) / 4000; s += ((k * Math.PI) / L * Math.cos(t)) ** 2 - Math.sin(t) ** 2; } near((s * L) / 8000, (F[k - 1] * Math.PI) / 4, 1e-6); }); }
  // Zigzags: never 0 with both parts. The straight wall never costs less than 8/3.
  for (let n = 1; n <= 10; n++) for (let s = 0; s <= 6; s++) assert.ok(T.zigzag(n, s / 4, true) > 0); assert.equal(T.zigzag(4, 1, false), 0); for (const e of [0.2, 0.1, 0.05]) for (let w = 1; w <= 12; w++) assert.ok(T.wall(e, w / 20) > 8 / 3);
  // The landscape is flat at both passes, and every path has to climb at least to the lower one.
  near(T.PASS[0], 0.6895, 1e-4); near(T.PASS[1], 1.0791, 1e-4); near(T.land([-1, 0]), 0); near(T.land([1, 0]), 0); for (let y = -30; y <= 30; y++) assert.ok(T.land([0, y / 10]) >= T.PASS[0] - 1e-6);
  // Both necks satisfy the condition at the rings; the narrow film is larger; there is none above 1.33.
  for (const d of [0.2, 0.6, 1, 1.2, 1.32]) { const N = T.necks(d); assert.equal(N.length, 2); N.forEach((c) => near(c * Math.cosh(d / 2 / c), 1, 1e-8)); assert.ok(N[0] > N[1] && T.film(d, N[1]) > T.film(d, N[0])); } assert.deepEqual([T.necks(1.33).length, T.necks(1.6).length], [0, 0]); assert.ok(T.film(1, T.necks(1)[0]) < 2 && T.film(1.2, T.necks(1.2)[0]) > 2);
});

test('Analytic continuation: series, roots, windings, gaps, zeta and its symmetry', () => {
  const T = GERMS, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`), same = (a, b, e = 1e-9) => { near(a[0], b[0], e); near(a[1], b[1], e); };
  // In the disk the series tends to the function, outside of it does not.
  for (const f of ['p', 'q']) for (let s = 0; s < 60; s++) { const c = [((s * 7) % 23) / 4 - 2.9, ((s * 5) % 19) / 4 - 2.3], r = T.radius(f, c), t = s * 1.3, z = [c[0] + 0.6 * r * Math.cos(t), c[1] + 0.6 * r * Math.sin(t)]; same(T.taylor(f, c, z, 70), T.value(f, z), 1e-7); const w = [c[0] + 1.6 * r * Math.cos(t), c[1] + 1.6 * r * Math.sin(t)]; assert.ok(Math.hypot(...T.taylor(f, c, w, 70)) > 100); }
  same(T.value('q', [2, 0]), [0.2, 0]); near(T.radius('q', [Math.sqrt(3), 0]), 2);
  // Around 0 the root changes its sign.
  let w = [1, 0]; for (let i = 1; i <= 12; i++) w = T.root([Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)], w); same(w, [-1, 0]);
  const Q = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; assert.deepEqual([T.winding(Q, [0, 0]), T.winding([...Q].reverse(), [0, 0]), T.winding(Q, [3, 0]), T.winding(Q, [1, 0]), T.winding([...Q, ...Q], [0, 0])], [1, -1, 0, null, 2]);
  // Reflection: z² keeps it everywhere, iz only at 0.
  for (let s = 0; s < 40; s++) { const z = [((s * 7) % 11) / 4 - 1.25, (s % 6) / 4], v = T.image('q', z), u = T.image('q', [z[0], -z[1]]); same(u, [v[0], -v[1]]); }
  // The sum of all powers is 1/(1 − z). With gaps the value is large in all sixteen directions.
  near(T.ray('g', 0, 5), 32); near(T.ray('g', 8, 3), 1 / 1.875); for (let j = 0; j < 16; j++) assert.ok(T.ray('l', j, 12) > 3);
  // What the integral leaves falls to ζ(s) − 1/(s − 1) and stays between 0 and 1.
  for (const s of [0.25, 0.5, 0.75, 1.25, 2, 2.5]) { let b = 2; for (let N = 1; N <= 30; N++) { const { d } = T.strip(s, N); assert.ok(d > 0 && d <= 1 && d <= b); b = d; } near(T.strip(s, 4000).d - 4000 ** -s / 2, T.zeta([s, 0])[0] - 1 / (s - 1), 1e-5); } near(T.strip(1, 4000).d, 0.57734, 1e-4);
  near(T.zeta([2, 0])[0], Math.PI ** 2 / 6); near(T.zeta([0, 0])[0], -0.5); near(T.zeta([-1, 0])[0], -1 / 12); near(T.zeta([-2, 0])[0], 0, 1e-7); near(T.zeta([0.5, 0])[0], -1.4603545088, 1e-8); same(T.zeta([0.5, 14.134725142]), [0, 0], 1e-7);
  for (let a = -8; a <= 10; a++) for (let t = -29; t <= 29; t += 1) { const s = [a / 2, t], x = T.lambda(s), y = T.lambda([1 - s[0], -t]); if (!x || !y) { assert.ok(!x && !y); continue; } same(x, y, 1e-5 * (1 + Math.hypot(...x))); if (a === 1) near(x[1], 0, 1e-6); } assert.ok(T.lambda([0.5, 14])[0] < 0 && T.lambda([0.5, 15])[0] > 0);
});

test('Adèles: sizes, the box, near whole numbers, shells', () => {
  const T = ADELES;
  // The product of all sizes is 1.
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) { const [n, d] = T.fraction([a, b, c]); assert.ok(Math.abs(T.sizes(n, d).reduce((x, y) => x * y, 1) - 1) < 1e-9); assert.deepEqual([2, 3, 5].map((p) => T.order(n, d, p)), [a, b, c]); }
  assert.deepEqual([T.order(18, 5, 3), T.order(-12, 60, 5), T.order(0, 7, 2)], [2, -1, Infinity]);
  // Exactly one fraction with the denominator 60 moves the adele into the box.
  const inside = []; for (let n = -600; n <= 600; n++) { const { real, whole } = T.reduce(n); if (real >= -1e-9 && real < 1 - 1e-9 && whole.every(Boolean)) inside.push(n); } assert.deepEqual(inside, [149]);
  // Near whole numbers come in steps of 32, of 8 and of 72.
  const near = (e, f) => Array.from({ length: 81 }, (_, n) => n).filter((n) => T.apart(n, 1, 3, 2) <= e && T.apart(n, 1, 2, 3) <= f); assert.deepEqual([near(1 / 32, 1), near(1 / 8, 1 / 9)], [[11, 43, 75], [59]]);
  for (const p of [2, 3, 5]) for (const s of [0.5, 1, 2, 3]) { let old = 0; for (let N = 1; N < 7; N++) { const v = T.shells(p, s, N); assert.ok(v > old && v < 1 / (1 - p ** -s)); old = v; } assert.ok(Math.abs(T.shells(p, s, 200) - 1 / (1 - p ** -s)) < 1e-9); }
});

test('Sato–Tate: points and traces, the law, sequences, classes of primes', () => {
  const T = TRACES, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`);
  assert.equal(T.primes(2000).length, 303);
  // The quick count agrees with the list of points, and the theorem of Hasse holds.
  for (const c of 'ghiw') for (const p of T.primes(60)) if (T.good(c, p)) { assert.equal(T.trace(c, p), p - T.points(c, p).length); assert.ok(T.trace(c, p) ** 2 < 4 * p); }
  assert.deepEqual([T.trace('w', 19), T.trace('i', 13), T.trace('i', 29), T.angles('g').length, T.angles('i').length], [8, 6, -10, 300, 301]);
  // The law: the density has the integral 1, and the test functions have the mean 0.
  near(T.law(9).reduce((a, b) => a + b, 0), 1); near(T.law(9)[4], 1 / 9 + Math.sin(Math.PI / 9) / Math.PI);
  for (let n = 1; n < 7; n++) { let s = 0; for (let i = 0; i < 2000; i++) { const t = ((i + 0.5) * Math.PI) / 2000; s += ((Math.sin((n + 1) * t) / Math.sin(t)) * 2 * Math.sin(t) ** 2) / 2000; } near(s, 0, 1e-9); }
  // Primes 4k + 3 have the trace 0 on y² = x³ − x, primes 3k + 2 on y² = x³ + 1; the others are a sum of two squares with the odd one half of the trace.
  const zero = (q) => Math.abs(q.t - Math.PI / 2) < 1e-9; for (const q of T.angles('i')) { assert.equal(zero(q), q.p % 4 === 3); if (q.p % 4 === 1) { const u = Math.abs(T.trace('i', q.p)) / 2; assert.ok(u % 2 === 1 && Number.isInteger(Math.sqrt(q.p - u * u))); } } for (const q of T.angles('w')) assert.equal(zero(q), q.p % 3 === 2); assert.equal(T.angles('g').filter(zero).length, 5);
  near(Math.hypot(...T.centre('f', 1000, 5)), 1); near(Math.hypot(...T.centre('f', 1000, 3)), 0); for (let k = 1; k < 7; k++) assert.ok(Math.hypot(...T.centre('r', 1000, k)) < 0.01); assert.ok(Math.hypot(...T.centre('l', 1000, 1)) > 0.3);
  const ts = (c) => T.angles(c).map((q) => q.t); for (let n = 1; n < 7; n++) assert.ok(Math.abs(T.mean(ts('g'), n)) < 0.07); for (const c of 'iw') { assert.ok(T.mean(ts(c), 4) > 0.9); for (const n of [1, 2, 3]) assert.ok(Math.abs(T.mean(ts(c), n)) < 0.1); }
});

test('Mapping class groups: curves, twists, shapes, forms, the number of Casson', () => {
  const T = TWISTS, { a, b, A, B } = T.TWISTS, one = [1, 0, 0, 1], pow = (M, n) => (n ? T.times(M, pow(M, n - 1)) : one);
  // The twists and their relations.
  assert.deepEqual(T.times(a, A), one); assert.deepEqual(T.times(b, B), one); assert.deepEqual(T.times(T.times(a, b), a), T.times(T.times(b, a), b)); assert.deepEqual(pow(T.MAPS.r, 6), one); assert.deepEqual(pow(T.MAPS.r, 3), [-1, 0, 0, -1]);
  assert.deepEqual(T.steps('s', 5), [5, 1]); assert.deepEqual(T.steps('c', 3), [8, 5]); assert.deepEqual(T.steps('r', 6), [0, 1]);
  // The pieces of a curve have the right total length, stay in the square, and meet the sides |m| and |n| times.
  for (const [m, n] of [[1, 0], [0, 1], [2, 3], [-2, 3], [2, 2], [3, 0], [-3, -1]]) { const w = T.wrap(m, n), near = (x, y) => Math.abs(x - y) < 1e-6; assert.ok(near(w.reduce((s, [p, q]) => s + Math.hypot(p[0] - q[0], p[1] - q[1]), 0), Math.hypot(m, n))); assert.ok(w.flat(2).every((x) => x > -1e-6 && x < 1 + 1e-6)); assert.equal(w.flat().filter((p) => near(p[1], 0)).length, m && !n ? 0 : Math.abs(n)); }
  // Shapes: the inversion is its own inverse, and three moves lead into the standard region.
  const z = T.flip(T.flip([0.4, 0.3])); assert.ok(Math.abs(z[0] - 0.4) + Math.abs(z[1] - 0.3) < 1e-9); const w = T.flip([0.4, 0.4]); assert.ok(!T.inside(w) && T.inside([w[0] + 1, w[1]]) && T.inside([0, 1]));
  assert.deepEqual([T.value('p', [1, 2]), T.value('n', [1, 2]), T.value('h', [1, 3])], [5, -3, 6]);
  // Which forms are smooth.
  const ok = (...q) => T.verdict(...q).smooth; assert.deepEqual([ok(0, 0, 0), ok(1, 0, 0), ok(1, 4, 0), ok(2, 2, 0), ok(2, 3, 0), ok(3, 4, 0), ok(1, 0, 1), ok(0, 2, 0)], [true, false, false, false, true, false, true, true]); assert.deepEqual([T.verdict(2, 3, 0).rank, T.verdict(2, 3, 0).sign, T.verdict(1, 0, 1).sign], [22, -16, -7]);
  // Half of the second derivative at 1 is the coefficient of the parabola.
  for (const k of 'utef') { const { a: c } = T.KNOTS[k], h = 1e-3; assert.ok(Math.abs((1 - T.alexander(c, h)) / h ** 2 - c) < 1e-5); assert.equal(T.casson(k, -2), -2 * c + 0); }
});

test('Geometric group theory: words, lengths, balls, ends, triangles, the algorithm of Dehn', () => {
  const T = CAYLEY, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`);
  assert.equal(T.reduce('abBAab'), 'ab'); assert.equal(T.reduce('ab' + T.inverse('ab')), ''); assert.equal(T.show('aB'), 'a b⁻¹');
  // Walks: the commutator closes on the grid and not on the tree; the three relations close in the group with six elements.
  assert.ok(T.closed('z', 'abAB') && !T.closed('f', 'abAB') && !T.closed('s', 'abAB')); for (const w of ['aaa', 'bb', 'abab']) assert.ok(T.closed('s', w)); assert.equal(new Set(['', 'a', 'aa', 'b', 'ab', 'aab'].map((w) => T.place('s', w).join())).size, 6);
  // Lengths with the steps 2 and 3, against a search.
  const best = { 0: 0 }; let last = [0]; for (let n = 1; n < 9; n++) { const next = []; for (const x of last) for (const s of [2, -2, 3, -3]) if (!(x + s in best)) { best[x + s] = n; next.push(x + s); } last = next; } for (let n = 0; n <= 15; n++) { const s = T.steps(n); assert.equal(s.length, best[n]); assert.equal(s.reduce((a, b) => a + b, 0), n); }
  assert.equal(T.broken('d', 2, 0), null); assert.equal(T.broken('r', 1, 2), null); assert.ok(T.broken('r', 1, 1) && T.broken('d', 1, 4) && T.broken('s', 4, 4));
  // Balls: the free group and the grid, counted again from words and places.
  for (const g of 'zf') { let W = ['']; const seen = new Set(['']); for (let n = 1; n < 5; n++) { const next = []; for (const w of W) for (const c of 'aAbB') { const r = T.reduce(w + c), key = g === 'f' ? r : T.place('z', r).join(); if (g === 'z' && T.closed('z', r)) continue; if (!seen.has(key) && r.length === n) { seen.add(key); next.push(r); } } W = next; assert.equal(T.ball(g, n), seen.size); } }
  assert.deepEqual([1, 2, 3, 4].map((n) => T.ball('h', n)), [5, 17, 53, 135]); assert.equal(T.pieces('f', 2), 36);
  // Triangles: the hyperbolic side is as long as the distance, and the thickness stays below ln(1 + √2).
  const p = [0.6, 0.2], q = [-0.3, 0.7], S = T.side('h', p, q, 50); near(S.slice(1).reduce((s, x, i) => s + T.dist('h', x, S[i]), 0), T.dist('h', p, q), 1e-3); near(Math.hypot(S[50][0] - q[0], S[50][1] - q[1]), 0);
  const tri = (r) => [90, 210, 330].map((d) => [r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180)]); assert.ok(T.thick('h', tri(0.95)).d > 0.85); for (const r of [0.3, 0.6, 0.9, 0.95]) assert.ok(T.thick('h', tri(r), 80).d < Math.log(1 + Math.SQRT2) + 0.02); near(T.thick('e', tri(0.8)).d, 2 * T.thick('e', tri(0.4)).d, 1e-9);
  // Dehn: two words end empty or not, and each step makes the word shorter.
  for (const k in T.WORDS) { const L = T.run(T.WORDS[k]); L.slice(1).forEach((w, i) => assert.ok(w.length < L[i].length)); assert.equal(L[L.length - 1].length, { p: 0, q: 8, r: 5 }[k]); }
});

test('Deformation theory: derivatives, essential terms, gluing, orders, small rings, genus', () => {
  const T = LIFT, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`);
  // The derivatives agree with difference quotients, and the paths lie on the curves.
  for (const c in T.CURVES) { const { f, d, at } = T.CURVES[c], h = 1e-5, [x, y] = [0.7, -0.4], g = d(x, y); near((f(x + h, y) - f(x - h, y)) / (2 * h), g[0], 1e-6); near((f(x, y + h) - f(x, y - h)) / (2 * h), g[1], 1e-6); if (at) for (let u = -8; u <= 8; u++) near(f(...at(u)), 0); }
  // A singular point on each curve but the circle.
  for (const [c, n] of [['c', 1], ['n', 2], ['x', 1], ['o', 0]]) { let k = 0; for (let u = -8; u <= 8; u++) if (Math.hypot(...T.CURVES[c].d(...T.CURVES[c].at(u))) < 1e-9) k++; assert.equal(k, n); }
  assert.deepEqual(['s', 'x', 'c', 't'].map((c) => { let k = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k += +T.changes(c, i, j); return k; }), [0, 1, 2, 3]);
  // The level lines of a circle have the right length.
  near(T.level((x, y) => x * x + y * y - 1, 1.5, 60).reduce((s, [p, q]) => s + Math.hypot(p[0] - q[0], p[1] - q[1]), 0), 2 * Math.PI, 0.02);
  for (let d = -6; d <= 3; d++) { let k = 0; for (let x = -9; x <= 9; x++) k += +T.split(d, x).left; assert.equal(k, Math.max(0, -d - 1)); }
  assert.deepEqual([T.blocked('x', 1, 1), T.blocked('x', 2, 0), T.blocked('c', 1, 0), T.blocked('c', 0, 1), T.blocked('d', 1, 0), T.blocked('s', 1, 0), T.blocked('s', 0, 1)], [2, Infinity, 3, 2, 2, Infinity, 1]);
  // The numbers of solutions, counted again one by one.
  for (const p of [2, 3]) for (const n of [1, 2, 3, 4]) { const E = Array.from({ length: p ** (n - 1) }, (_, i) => Array.from({ length: n }, (_, k) => (k ? Math.floor(i / p ** (k - 1)) % p : 0))), zero = (a, b) => E[0].every((_, m) => { let s = 0; for (let i = 0; i <= m; i++) s += a[i] * b[m - i]; return s % p === 0; }); assert.equal(T.count('l', p, n), E.length); assert.equal(T.count('d', p, n), E.filter((a) => zero(a, a)).length); assert.equal(T.count('x', p, n), E.reduce((s, a) => s + E.filter((b) => zero(a, b)).length, 0)); }
  for (let g = 0; g < 6; g++) assert.equal(T.moves(g).zero - T.moves(g).one, 3 - 3 * g);
});

test('Index theorem: symbols, turns, sections, genus, signatures, heat', () => {
  const T = INDEX, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`);
  assert.deepEqual([T.small('c', 1), T.small('c', 0.5), T.small('i', 0.5)], [{ ker: 1, coker: 1 }, { ker: 0, coker: 0 }, { ker: 1, coker: 0 }]);
  // The symbols from their factors i xi and i eta, by complex multiplication.
  const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], add = ([a, b], [c, d]) => [a + c, b + d], k = (s, [a, b]) => [s * a, s * b];
  for (const [x, y] of [[1, 0.5], [-0.7, 2], [0.3, -1.1]]) {
    const X = [0, x], Y = [0, y], c = k(0.5, add(X, mul([0, 1], Y))), a = k(0.5, add(X, mul([0, -1], Y)));
    for (const [n, z] of Object.entries({ l: add(mul(X, X), mul(Y, Y)), w: add(mul(X, X), k(-1, mul(Y, Y))), h: k(-1, mul(Y, Y)), c, b: c, a, q: mul(c, c) })) { near(T.SYMBOLS[n](x, y)[0], z[0]); near(T.SYMBOLS[n](x, y)[1], z[1]); }
  }
  assert.deepEqual(['b', 'a', 'l', 'q'].map(T.turns), [1, -1, 0, 2]);
  // Serre duality: the cokernel for the degree d is the kernel for the degree 2g - 2 - d.
  for (let g = 0; g < 5; g++) for (let d = -3; d < 9; d++) { const [a, b] = T.sections(g, d), [p, q] = T.sections(g, 2 * g - 2 - d); assert.deepEqual([a - (d + 1 - g), b - (d + 1 - g)], [p, q]); }
  for (let g = 0; g < 6; g++) assert.deepEqual(['e', 'f', 'v'].map((o) => T.pair(o, g)[0] - T.pair(o, g)[1]), [2 - 2 * g, 1 - g, 3 - 3 * g]);
  assert.deepEqual([T.squares(1, 0, 0), T.squares(0, 1, 0), T.squares(0, 0, 1)], [[3, 19], [1, 1], [1, 0]]);
  for (let d = 0; d < 5; d++) for (const t of [1 / 64, 0.25, 1]) near(T.trace(d, t, 0) - T.trace(d, t, 1), d + 1);
  // For small times the sum behaves like 1/t plus a constant.
  near(T.trace(0, 0.004, 0), 250 + 1 / 3, 0.01);
});

test('Automorphic forms: places, lifts, Δ on the group, parameters, Euler product, Eisenstein series', () => {
  const T = AUTO, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`), gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const bad = (m) => [2, 3, 5, 7, 11].filter((p) => { const q = T.local(m, p); return !(q.whole && q.unit); });
  assert.deepEqual(['t', 'h', 'f', 's', 'x'].map(bad), [[], [2], [5], [3], [2, 3, 5, 7]]);
  for (const n of [5, 6]) for (let c = 0; c < n; c++) for (let d = 0; d < n; d++) { const u = T.lift(n, c, d); assert.equal(u !== null, gcd(gcd(c, d), n) === 1); if (u) assert.deepEqual([u[0] % n, u[1] % n, gcd(...u)], [c, d, 1]); }
  assert.deepEqual(T.TAU.slice(1, 13), [1, -24, 252, -1472, 4830, -6048, -16744, 84480, -113643, -115920, 534612, -370944]);
  // φ is the same for each γ, and a rotation by t degrees multiplies it by e^(12 i t).
  const v = T.phi(T.matrix('1', 0)); for (const g of ['T', 'S', 'U']) { const w = T.phi(T.matrix(g, 0)); near(v[0], w[0], 1e-8); near(v[1], w[1], 1e-8); }
  const w = T.phi(T.matrix('S', 10)), a = (120 * Math.PI) / 180; near(w[0], v[0] * Math.cos(a) - v[1] * Math.sin(a), 1e-8); near(w[1], v[0] * Math.sin(a) + v[1] * Math.cos(a), 1e-8);
  const p = T.point(T.matrix('1', 35)); near(p[0], 0.3); near(p[1], 1.1);
  for (const [f, k] of [['4', 4], ['6', 6], ['d', 12]]) { const x = 0.2, y = 1.1, n = x * x + y * y, z = T.form(f, -x / n, y / n), u = T.form(f, x, y), r = Math.hypot(x, y) ** k, b = k * Math.atan2(y, x); near(z[0], r * (u[0] * Math.cos(b) - u[1] * Math.sin(b)), 1e-6); near(z[1], r * (u[0] * Math.sin(b) + u[1] * Math.cos(b)), 1e-6); }
  for (const l of [-2.5, -1, 0, 2, 2.25]) { const [x, y] = T.roots(l); near(x[0] + y[0], l); near(x[0] * y[0] - x[1] * y[1], 1); near(x[0] * y[1] + x[1] * y[0], 0); }
  // The factor at 3 is the sum over the powers of 3.
  let s = 0; for (let n = 1; n < 240; n *= 3) s += T.TAU[n] * n ** (-5.5 - 3); near(s, T.factor(3, 3), 1e-7);
  // The numbers are exact also far out: τ(mn) = τ(m) τ(n), and Deligne's bound.
  assert.equal(T.TAU[221], T.TAU[13] * T.TAU[17]); assert.equal(T.TAU[209], T.TAU[11] * T.TAU[19]); assert.ok(Math.abs(T.TAU[229]) <= 2 * 229 ** 5.5);
  near(T.gamma(0.5), Math.sqrt(Math.PI), 1e-8); near(T.gamma(4), 6, 1e-7); near(T.zeta(2), Math.PI ** 2 / 6, 1e-9); near(T.zeta(0.5), -1.4603545088, 1e-8);
  near(T.scatter(1 + 1e-6) * 1e-6, 3 / Math.PI, 1e-5);
  assert.deepEqual(T.angles(3, 20), [60, 20, -20, -60]);
});

test('Advanced complex analysis: growth, solutions, Bloch disks, products, sums of poles, Nevanlinna, kernels', () => {
  const T = ENTIRE, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`), h = 1e-5;
  for (const f of ['p', 'e', 'c']) for (const s of [0, 1.3, 2.9]) near((T.growth(f, s + h) - T.growth(f, s - h)) / (2 * h), T.steep(f, s), 1e-4);
  for (const f of ['q', 'l', 'j', 'x']) for (const s of [-0.6, 0, 0.6]) assert.ok(T.circles(f, s) <= (T.circles(f, s - 0.3) + T.circles(f, s + 0.3)) / 2 + 1e-12);
  const [x, y] = T.logs([-1, 0.5], 3); near(Math.exp(x) * Math.cos(y), -1); near(Math.exp(x) * Math.sin(y), 0.5); const z = T.inverse([3, 4]); near(z[0], 0.12); near(z[1], -0.16);
  // The disk really lies in the image: on the edge of the source disk, f stays at least that far from f(x).
  for (const n of [1, 2, 4]) for (const c of [-0.2, 0, 0.7]) { const [r, R] = T.covered(n, c); for (let i = 0; i < 90; i++) { const t = (i * Math.PI) / 45, u = Math.exp(n * (c + r * Math.cos(t))), v = n * r * Math.sin(t), w = Math.exp(n * c); assert.ok(Math.hypot(u * Math.cos(v) - w, u * Math.sin(v)) / n >= R - 1e-9); } }
  near(T.product(false, 99, -1), 100, 1e-9); near(T.product(true, 4000, -1), Math.exp(-0.5772156649), 1e-3); assert.equal(T.product(true, 9, 3), 0);
  near(T.polesum(1, 7, 0.5), 1 / 7.5); near(T.polesum(1, 4000, 0.3), T.limitsum(1, 0.3), 1e-3); near(T.polesum(2, 4000, 0.3), T.limitsum(2, 0.3), 1e-3);
  // The first main theorem for e^z: the sum of the two parts stays near r / π.
  for (const r of [7, 15, 26]) { const [m, N] = T.parts('1', r); assert.ok(Math.abs(m + N - r / Math.PI) < 0.8, `${m + N}`); } assert.deepEqual(T.parts('0', 10), [10 / Math.PI, 0]);
  for (const t of [0.2, 0.7, 0.99]) near(T.inner(T.walk('c', t)), Math.exp(-1)); near(T.inner([0.5, 0]), Math.exp(-3)); near(T.inner([0, 0]), Math.exp(-1));
  near(T.kernel(0.5)[0], 16 / 9); near(T.kernel(0.5)[1], 4); near(Math.hypot(...T.affine(0.4, 1, 0.5)), 1.4); near(Math.hypot(...T.affine(0.4, 1, 0.5 + Math.PI / 2)), 0.6);
});

test('Group cohomology: turns of a lattice, errors of a choice, coboundaries, cyclic groups, extensions of maps, powers', () => {
  const T = COCYCLES, R3 = [0, 1, 2], near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} and ${b}`);
  // The number of classes of shifts: 4, 3, 2 and 1 for the turns by 180, 120, 90 and 60 degrees.
  for (const [m, k] of [['2', 4], ['3', 3], ['4', 2], ['6', 1]]) { let n = 0; for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) { const c = T.center(m, [x, y]), [a, b, d, e] = T.TURNS[m]; near(a * c[0] + b * c[1] + x, c[0]); near(d * c[0] + e * c[1] + y, c[1]); if (c.every((v) => Math.abs(v - Math.round(v)) < 1e-9)) n++; } assert.equal(144 / n, k); }
  // Errors are 2-cocycles for each choice, and only the product has a choice without errors.
  for (const E of ['9', '3']) { let zero = 0; for (const a of R3) for (const b of R3) { const c = (g, h) => T.factor(E, a, b, g % 3, h % 3); for (const g of R3) for (const h of R3) for (const k of R3) assert.equal((c(h, k) - c(g + h, k) + c(g, h + k) - c(g, h) + 9) % 3, 0); if (R3.every((g) => R3.every((h) => !c(g, h)))) zero++; assert.equal((c(1, 1) + c(1, 2)) % 3, E === '9' ? 1 : 0); } assert.equal(zero, E === '9' ? 0 : 3); }
  let hom = 0; for (const x of R3) for (const y of R3) for (const z of R3) if (R3.every((g) => R3.every((h) => T.coboundary([x, y, z], g, h) === 0))) hom++; assert.equal(hom, 3);
  // The sizes for cyclic groups against a count of all elements.
  for (let n = 1; n < 7; n++) for (let m = 2; m < 10; m++) for (const u of T.actions(n, m)) { const M = [...Array(m).keys()], s = T.sizes(n, m, u), N = (x) => { let v = x, t = 0; for (let i = 0; i < n; i++) { t += v; v = (v * u) % m; } return t % m; }, fix = M.filter((x) => (x * u) % m === x).length; assert.equal(s.fixed, fix); assert.equal(s.odd, M.filter((x) => N(x) === 0).length / new Set(M.map((x) => ((u - 1) * x) % m)).size); assert.equal(s.even, fix / new Set(M.map(N)).size); }
  assert.deepEqual(['c4', 'v4', 'c6', 's3'].map((g) => [2, 3].map((k) => { const t = T.stages(g, k); return [t.top, t.all, t.low, t.reach].join(); })), [['2,2,2,1', '1,1,1,1'], ['2,4,2,2', '1,1,1,1'], ['2,2,1,1', '1,3,3,3'], ['2,2,1,1', '1,1,1,1']]);
  for (const p of [5, 7, 11, 13]) assert.deepEqual([...T.powers(p)].sort((a, b) => a - b), [...Array(p - 1).keys()].map((i) => i + 1));
});

test('Group schemes: points over remainders, roots of one, powers of a sum, two probes, tangent directions, torsors', () => {
  const T = TORSORS;
  assert.deepEqual(T.points('2', 8), [1, 3, 5, 7]); assert.deepEqual(T.points('3', 7), [1, 2, 4]); assert.equal(T.points('m', 12).length, 4); assert.equal(T.points('a', 9).length, 9);
  // Each of these sets is a group: closed under its operation, with the neutral element.
  for (let m = 2; m < 17; m++) for (const G of ['m', '2', '3']) { const L = T.points(G, m); assert.ok(L.includes(1 % m)); for (const x of L) for (const y of L) assert.ok(L.includes((x * y) % m)); if (G === '2' && m > 2) assert.equal(L.length % 2, 0); }
  assert.deepEqual(T.roots(12, 2), { count: 3, times: 4 }); assert.deepEqual(T.roots(9, 3), { count: 1, times: 9 }); assert.deepEqual(T.roots(12, 0), { count: 12, times: 1 }); assert.deepEqual(T.roots(10, 5), { count: 2, times: 5 });
  assert.deepEqual(T.row(4, 0), [1, 4, 6, 4, 1]); for (const p of [2, 3, 5]) for (let d = 2; d < 10; d++) { let q = d; while (q % p === 0) q /= p; assert.equal(T.row(d, p).slice(1, -1).every((v) => v === 0), q === 1); }
  // The probe against a direct multiplication of the numbers a + b epsilon.
  for (const p of [2, 3, 5]) for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { let x = [1, 0]; for (let i = 0; i < p; i++) x = [(x[0] * a) % p, (x[0] * b + x[1] * a) % p]; for (const [G, w] of [['c', [a, b]], ['m', [1, 0]], ['l', [0, 0]]]) assert.equal(T.probe(G, p, a, b), x[0] === w[0] && x[1] === w[1]); }
  const count = (G, p) => { let n = 0; for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) n += T.probe(G, p, a, b) ? 1 : 0; return n; }; for (const p of [2, 3, 5]) for (const G of ['c', 'm', 'l']) assert.equal(count(G, p), p);
  assert.equal(T.slope('s', 2, [1, 1]), 0); assert.equal(T.slope('s', 0, [1, 1]), 2); assert.equal(T.slope('h', 0, [1, -1]), 0); assert.equal(T.slope('h', 2, [1, 0]), 1);
  for (const n of [1, 2, 3, 4, 5, 6]) for (const a of [-8, -1, 1, 8]) { const r = Math.abs(a) ** (1 / n), L = T.fibre(n, a); assert.equal(L.length, n); for (const t of L) { assert.ok(Math.abs(r ** n * Math.cos(n * t) - a) < 1e-9); assert.ok(Math.abs(r ** n * Math.sin(n * t)) < 1e-9); } assert.equal(L.filter((t) => Math.abs(Math.sin(t)) < 1e-9).length, n % 2 ? 1 : a > 0 ? 2 : 0); }
});

test('Singular cubics: real curves, points on a line, reduction, kinds of nodes, the bound of Hasse, change of scale', () => {
  const T = NODAL, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`), m = (a, n) => ((a % n) + n) % n;
  for (let a = -4; a < 5; a++) for (let b = -4; b < 5; b++) { const R = T.roots(a, b); for (const x of R) near(x ** 3 + a * x + b, 0); assert.equal(R.length, T.disc(a, b) < 0 ? 3 : T.disc(a, b) > 0 || !a ? 1 : 2); for (const L of T.pieces(a, b, 4)) for (const [x, y] of L) { near(y * y, x ** 3 + a * x + b, 1e-7); assert.ok(Math.abs(y) < 4.001); } }
  assert.deepEqual(T.pieces(-3, -2, 4)[0], [[-1, 0]]); for (const c of [-1, 0, 1]) for (const t of [-1.5, 0.25, 1]) { const [x, y] = T.second(c, t); near(y * y, x ** 3 + c * x * x); near(y, t * x); }
  // Three points with the rule for their numbers lie on one line.
  for (const [C, L] of [['c', [-2, -1.5, 0.75, 1]], ['n', [-4, -2, 0.25, 8]]]) for (const v of L) for (const w of L) { const [p, q, r] = [v, w, T.third(C, v, w)].map((u) => T.place(C, u)); if (v === w || !r) continue; near((q[0] - p[0]) * (r[1] - p[1]), (q[1] - p[1]) * (r[0] - p[0]), 1e-6); for (const [x, y] of [p, q, r]) near(y * y, x ** 3 + (C === 'n' ? x * x : 0), 1e-6 * (1 + y * y)); }
  // The number of points decides the kind of a node, and the bound of Hasse holds for all smooth curves.
  for (const p of [5, 7, 11, 13]) { for (let x = 0; x < 5; x++) { const [a, b] = [m(-3 * x * x, p), m(2 * x ** 3, p)], k = T.kind(a, b, p); assert.equal(T.singular(a, b, p), x); assert.equal(T.solutions(a, b, p).length - p, { add: 0, split: -1, non: 1 }[k]); } let all = 0; for (const [N, n] of T.census(p)) { assert.ok((p + 1 - N) ** 2 <= 4 * p); all += n; } assert.equal(all, p * p - p); }
  assert.deepEqual([[2, 3, 5], [2, 3, 11], [-2, 1, 5], [0, 7, 7], [2, 3, 7]].map(([a, b, p]) => T.kind(a, b, p) === 'good' ? 'good' : T.kind(a, b, p) === 'add' ? 'cusp' : 'node'), ['node', 'node', 'node', 'cusp', 'good']); assert.equal(T.census(7).get(13), 1);
  assert.deepEqual(T.scale(4, 6, 0), { from: [4, 6, 12], k: 1, to: [0, 0, 0], kind: 'good' }); assert.equal(T.scale(0, 0, 2).kind, 'mult'); assert.equal(T.scale(2, 3, 1).kind, 'add'); assert.equal(T.scale(8, 12, 3).k, 2); assert.deepEqual(T.scale(5, 7, 0).to, [1, 1, 2]);
});

test('Quadratic forms: change of basis, reduction, class groups, remainders, primes of discriminant -23', () => {
  const T = GENERA, D = (f) => f[1] ** 2 - 4 * f[0] * f[2], key = (f) => f.join();
  for (const v of [[1, 1], [2, 1], [3, -1]]) for (const w of [[0, 1], [1, 0], [-2, 2]]) { const f = [1, 0, 5], g = T.change(f, v, w), d = v[0] * w[1] - v[1] * w[0]; assert.equal(D(g), d * d * -20); for (const [x, y] of [[1, 2], [-3, 1]]) assert.equal(T.value(g, x, y), T.value(f, x * v[0] + y * w[0], x * v[1] + y * w[1])); }
  // Class numbers from the tables, and each form of a small box reduces to one of the list.
  assert.deepEqual([3, 4, 15, 20, 23, 47, 56, 71, 84, 95, 163].map((n) => T.reduced(-n).length), [1, 1, 2, 2, 3, 5, 4, 7, 4, 8, 1]);
  for (let a = 1; a < 9; a++) for (let b = -9; b < 10; b++) for (let c = 1; c < 9; c++) { const f = [a, b, c], n = -D(f); if (n <= 0) continue; const r = T.reduce(f); assert.equal(D(r), -n); assert.ok(Math.abs(r[1]) <= r[0] && r[0] <= r[2] && (r[1] >= 0 || (-r[1] < r[0] && r[0] < r[2])), key(r)); }
  // The classes form a commutative group, and products of values are values of the product.
  for (const n of [20, 23, 47, 56, 71, 84, 95]) { const L = T.reduced(-n), K = L.map(key), m = L.map((f) => L.map((g) => K.indexOf(key(T.compose(f, g))))); L.forEach((_, i) => { assert.equal(m[0][i], i); assert.equal(new Set(m[i]).size, L.length); L.forEach((__, j) => { assert.ok(m[i][j] >= 0); assert.equal(m[i][j], m[j][i]); L.forEach((___, k) => assert.equal(m[m[i][j]][k], m[i][m[j][k]])); }); }); L.forEach((f, i) => L.forEach((g, j) => { const h = L[m[i][j]], w = f[0] * g[0]; let hit = false; for (let x = -40; x < 41; x++) for (let y = -40; y < 41; y++) hit ||= T.value(h, x, y) === w; assert.ok(hit); })); }
  assert.deepEqual([20, 23, 56, 84].map((n) => new Set(T.reduced(-n).map((f) => T.residues(f).join())).size), [2, 1, 2, 4]);
  assert.equal(T.PRIMES.length, 30); for (const p of T.PRIMES) if (p !== 23) assert.equal(T.cubic(p), [1, 3, 0][T.which(p)], String(p)); assert.equal(T.cubic(23), 2);
});

test('Abelian varieties: maps of tori, theta series, torsion, Weil polynomials, reduction, descent', () => {
  const T = ABELIAN, close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`);
  // a and aτ lie in the lattice exactly when hom says so, and the degree is the index.
  for (const [t, s2] of Object.entries(T.SQUARES)) for (let x = -4; x <= 4; x++) for (let y = -2; y <= 2; y++) { const whole = (z) => Math.abs(z - Math.round(z)) < 1e-9; assert.equal(T.hom(t, x, y), whole(x / 2) && whole(y / 2) && whole((-y * s2) / 2), `${t} ${x} ${y}`); close(T.degree(t, x, y), (x / 2) ** 2 + ((y / 2) * Math.sqrt(s2)) ** 2); }
  // The series diverges exactly when a term in the picture has size one or more.
  for (let i = -1; i < 7; i++) for (let j = -6; j < 7; j++) for (let k = -1; k < 7; k++) { let big = false; for (let m = -3; m < 4; m++) for (let n = -3; n < 4; n++) if (m || n) big ||= T.term(i / 5, j / 5, k / 5, m, n) > 1 - 1e-9; assert.equal(big, !T.positive(i / 5, j / 5, k / 5), `${i} ${j} ${k}`); }
  assert.deepEqual(T.torsion('0', 6), [6, 6]); assert.deepEqual(T.torsion('o', 6), [6, 2]); assert.deepEqual(T.torsion('s', 6), [2, 2]); assert.deepEqual(T.torsion('s', 9), [1, 1]); assert.deepEqual(T.torsion('o', 9), [9, 1]);
  for (const q of [2, 3]) for (let a = -6; a < 7; a++) for (let b = -6; b < 13; b++) { const R = T.roots(q, a, b); for (const [x, y] of R) { let u = 0, v = 0; for (const c of [1, a, b, q * a, q * q]) [u, v] = [u * x - v * y + c, u * y + v * x]; close(u, 0); close(v, 0); } assert.equal(T.onCircle(q, a, b), R.every(([x, y]) => Math.abs(Math.hypot(x, y) - Math.sqrt(q)) < 1e-5), `${q} ${a} ${b}`); if (T.onCircle(q, a, b)) { const n = 1 + a + b + q * a + q * q; assert.ok(n >= (Math.sqrt(q) - 1) ** 4 - 1e-9 && n <= (Math.sqrt(q) + 1) ** 4); } }
  assert.deepEqual([1, 2, 3, 4, 7].map(T.dims), [[1, 1, 1], [4, 3, 3], [9, 6, 6], [16, 10, 9], [49, 28, 18]]);
  assert.deepEqual(T.reduction('gma'), [1, 1, 1, 3]); assert.deepEqual(T.reduction('mmm'), [0, 3, 0, 3]);
  for (let x = -8; x < 9; x++) for (let y = -7; y < 8; y++) { const c = T.descent([x, y]), e = c[c.length - 1]; assert.ok([0, -1].includes(e[0]) && [0, -1].includes(e[1])); c.slice(1).forEach((p, i) => p.forEach((v, k) => assert.ok([0, 1].includes(c[i][k] - 2 * v)))); assert.ok(c.length < 6); }
});

test('Analytic number theory: prime counts, explicit formula, positive sums, sieves, pairs of primes, means', () => {
  const T = SIEVES, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), lcm = (n) => { let m = 1; for (let k = 2; k <= n; k++) { let a = m, b = k; while (b) [a, b] = [b, a % b]; m = (m / a) * k; } return m; };
  assert.equal(T.PRIMES.length, 95); assert.equal(T.pi(100), 25); for (const n of [7, 10, 19, 30]) near(T.psi(n), Math.log(lcm(n))); assert.deepEqual([8, 9, 12, 49, 7].map(T.root), [2, 3, 0, 7, 7]);
  // With all thirty pairs the formula follows the staircase away from the jumps and takes the middle at a jump.
  near(T.explicit(7, 30), (T.psi(6) + T.psi(7)) / 2, 0.1); near(T.explicit(21.5, 30), T.psi(21), 0.35); assert.ok(T.error(30) < T.error(10) && T.error(10) < T.error(0));
  for (let a = 0; a < 7; a++) for (let b = 0; b < 9; b++) { let m = 1e9; for (let i = 0; i <= 2000; i++) { const t = (Math.PI * i) / 1000; m = Math.min(m, a + b * Math.cos(t) + Math.cos(2 * t)); } near(T.least(a, b), m, 1e-4); }
  assert.deepEqual([1, 3].map((r) => T.inClass(41, 4, r)), [6, 6]); assert.equal(T.inClass(500, 10, 5), 1);
  const sum = (k) => { let s = 0; for (let n = 1; n <= 100; n++) s += T.counted(n, k); return s; }; assert.deepEqual([0, 1, 2, 3, 4].map(sum), [100, -17, 28, 22, 22]); for (let n = 1; n <= 210; n++) assert.equal(T.counted(n, 4), [2, 3, 5, 7].some((p) => n % p === 0) ? 0 : 1);
  assert.deepEqual([4, 20, 100, 170, 180].map(T.pairs), [1, 2, 6, 9, 14]);
  const [x, y] = T.mean(Math.SQRT2, 12, 50); near(Math.hypot(x, y), Math.abs(Math.sin(Math.PI * 600 * Math.SQRT2) / Math.sin(Math.PI * 12 * Math.SQRT2)) / 50); near(Math.hypot(...T.mean(3 / 7, 7, 30)), 1);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 7; c++) assert.ok(T.left([a, b, c]).length <= T.bound([a, b, c])); assert.equal(T.left([1, 2, 3]).length, 23); for (let n = 1; n < 11; n++) assert.ok(T.left([1, 2, 3]).includes(n * n));
});

test('Mathematics and cryptography: units, RSA, exchange, points of a curve, noise, Schnorr', () => {
  const T = CIPHERS, all = (n) => Array.from({ length: n }, (_, i) => i);
  // Units have closed loops through 1, and primitive roots exist only for 2, 4, p^k and 2p^k.
  const roots = []; for (let n = 2; n <= 24; n++) { let most = 0; for (let a = 2; a <= 22; a++) { const { L, back } = T.path(a, n); assert.equal(back === 1, T.gcd(a, n) === 1); if (back === 1) { assert.equal(T.units(n).length % L.length, 0); most = Math.max(most, L.length); } } if (most === T.units(n).length) roots.push(n); } assert.deepEqual(roots, [2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 17, 18, 19, 22, 23]);
  for (let e = 1; e <= 21; e++) { const t = T.table(e), d = T.undo(e); assert.equal(new Set(t).size === 33, d > 0); if (d) t.forEach((c, m) => assert.equal(T.power(c, d, 33), m)); } assert.deepEqual([1, 11, 21].map((e) => T.table(e).every((c, m) => c === m)), [true, true, true]);
  assert.equal(new Set(T.POWERS.slice(1)).size, 100); assert.equal(T.POWERS.indexOf(3), 69); assert.equal(T.power(T.POWERS[50], 3, 101), T.POWERS[50]);
  const on = all(17).flatMap((x) => all(17).filter((y) => (y * y - x ** 3 - 2 * x - 2) % 17 === 0).map((y) => `${x},${y}`)), M = T.MULTIPLES; assert.deepEqual(M.slice(1).map(String).sort(), on.sort()); assert.equal(M.length, 19); for (const i of all(19)) for (const j of all(19)) assert.deepEqual(T.add(M[i], M[j]), M[(i + j) % 19]);
  for (let E = 0; E <= 14; E++) { const F = all(29).filter((g) => T.fits(g, E)); assert.ok(F.includes(11)); assert.equal(F.length > 1, E >= 12); if (E === 14) assert.equal(F.length, 29); }
  for (const r of all(11)) for (const c of all(11)) assert.deepEqual(all(11).filter((s) => T.accept(r, c, s)), [(r + 7 * c) % 11]);
  assert.equal(T.CLAIMS.map(([, b]) => b).join(''), 'paippaip');
});

test('Cobordism: pieces, Stiefel-Whitney numbers, levels, forms, one surgery, field theories', () => {
  const T = BORDISM, names = Object.keys(T.PIECES);
  // Every surface that starts with one circle: circles above plus Euler characteristic is odd.
  let all = [[]], seen = 0; for (let k = 0; k < 5; k++) { all = all.flatMap((L) => names.filter((p) => T.fits(L, p)).map((p) => [...L, p])); for (const L of all) { const c = T.levels(L); assert.ok(c.every((n) => n >= 0 && n <= 4)); assert.equal(Math.abs(c[k + 1] + T.euler(L)) % 2, 1); seen++; } } assert.ok(seen > 100);
  assert.equal(T.euler(['split', 'join', 'cap']), -1); assert.deepEqual(T.levels(['split', 'split']), [1, 2, 3]);
  // Projective spaces: all numbers vanish exactly in odd dimensions.
  const sums = (n, top = n) => (n ? Array.from({ length: Math.min(n, top) }, (_, i) => i + 1).flatMap((k) => sums(n - k, k).map((S) => [k, ...S])) : [[]]);
  for (let n = 1; n <= 10; n++) assert.equal(sums(n).some((S) => T.product(n, S) === 1), n % 2 === 0); assert.equal(T.product(4, [1, 1, 1, 1]), 1); assert.equal(T.product(4, [2, 2]), 0);
  for (let c = -4; c <= 4; c += 0.5) { const P = T.points(c); P.forEach((x) => assert.ok(Math.abs(3 * x - x ** 3 - c) < 1e-9)); assert.equal(P.length, Math.abs(c) < 2 ? 3 : Math.abs(c) === 2 ? 2 : 1); if (Math.abs(c) !== 2) assert.equal(P.reduce((s, x) => s + Math.sign(1 - x * x), 0), -1); }
  for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) for (let h = 0; h <= 3; h++) { const f = T.four(a, b, h); assert.equal((f.sign + f.euler) % 2, 0); assert.equal(f.p1, 3 * f.sign); }
  assert.deepEqual(['s', 't', 'x'].map((o) => [T.circles(o, false), T.circles(o, true)]), [[1, 2], [2, 1], [1, 1]]);
  assert.equal(T.field(2, 3, 2).value, 5); assert.equal(T.field(2, 2, 0).value, 1); for (const u of [1, 2, 3, 4]) for (const v of [1, 2, 3, 4]) { assert.equal(T.field(u, v, 1).value, 2); for (const g of [0, 1, 2, 3]) { const [x, y] = T.field(u, v, g).state; assert.ok(Math.abs(x / u + y / v - T.field(u, v, g).value) < 1e-12); } }
});

test('Resolution of singularities: multiplicity, blow-up, squares, missing powers, trees, integrals', () => {
  const T = BLOWUPS, at = (k, x, y) => T.CURVES[k].terms.reduce((s, [c, i, j]) => s + c * x ** i * y ** j, 0), eq = { p: (x, y) => y - x * x, n: (x, y) => at('n', x, y), c: (x, y) => at('c', x, y), t: (x, y) => at('t', x, y) }, div = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  for (const k of ['s', 'n', 'c', 't']) { for (const x of [0.3, 0.8, 1.2]) for (const y of T.CURVES[k].y(x)) assert.ok(Math.abs(at(k, x, y)) < 1e-9); for (let m = -2; m <= 2; m += 0.25) assert.ok(T.contact(k, m) >= (k === 's' ? 1 : 2)); }
  assert.deepEqual([T.contact('s', -1), T.contact('n', 1), T.contact('n', -1), T.contact('n', 0.5), T.contact('c', 0), T.contact('t', 0)], [3, 3, 3, 2, 3, 4]);
  for (const k of ['p', 'n', 'c', 't']) for (let t = -1.5; t <= 1.5; t += 0.25) { const [x, y, m] = T.MOVE[k](t); assert.ok(Math.abs(eq[k](x, y)) < 1e-9); assert.ok(Math.abs(y - x * m) < 1e-9); }
  // Squares: the areas add up, the sides never grow, and for one branch the sum of m(m-1)/2 is the number of missing powers.
  for (let a = 2; a <= 8; a++) for (let b = 2; b <= 11; b++) { const L = T.squares(a, b).map(([s]) => s); assert.equal(L.reduce((s, m) => s + m * m, 0), a * b); L.forEach((m, i) => assert.ok(!i || m <= L[i - 1])); if (div(a, b) === 1) { const g = T.gaps(a, b, 80); assert.equal(g.length, ((a - 1) * (b - 1)) / 2); assert.equal(L.reduce((s, m) => s + (m * (m - 1)) / 2, 0), g.length); if (g.length) assert.equal(g[g.length - 1], a * b - a - b); } }
  for (let p = 1; p <= 7; p++) for (let q = 1; q <= 7; q++) for (let r = 1; r <= 8; r++) { const n = p + q + r - 2, M = Array.from({ length: n }, () => Array(n).fill(0)); let c = 1; const join = (i, j) => { M[i][j] = M[j][i] = -1; }; for (let i = 0; i < n; i++) M[i][i] = 2; for (const len of [p, q, r]) { let last = 0; for (let j = 1; j < len; j++) { join(last, c); last = c++; } } let d = 1; for (let i = 0; i < n; i++) { let k = i; while (k < n && Math.abs(M[k][i]) < 1e-9) k++; if (k === n) { d = 0; break; } if (k !== i) { [M[i], M[k]] = [M[k], M[i]]; d = -d; } d *= M[i][i]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let l = i; l < n; l++) M[j][l] -= f * M[i][l]; } } const t = T.tree([p, q, r]); assert.ok(Math.abs(d - t.det) < 1e-6); assert.equal(t.det === 1, [p, q, r].sort().join() === '2,3,5'); }
  assert.deepEqual([[1, 3, 4], [2, 2, 6], [3, 2, 3], [4, 3, 2], [2, 3, 5]].map((A) => { const t = T.tree(A); return [t.name, t.order]; }), [['A6', 7], ['D8', 24], ['E6', 24], ['E7', 48], ['E8', 120]]);
  for (const [k, v] of [['n', 1], ['l', 2 / 3], ['c', 5 / 6], ['q', 7 / 10]]) assert.ok(Math.abs(T.threshold(k) - v) < 1e-12);
});

test('Surgery theory: framings, signs, slides, units, kernels, Arf invariant, spheres', () => {
  const T = HANDLES;
  for (let n = -5; n <= 5; n++) { const L = T.meets(n); assert.equal(L.length, Math.abs(n)); for (const x of L) { assert.ok(x > 0 && x < 1); assert.ok(Math.abs((((n * x + 0.25 - 0.5) % 1) + 1.5) % 1 - 0.5) < 1e-9); } }
  for (let a = 0; a <= 12; a++) for (const [k, s] of [['d', 1], ['s', 0]]) { const c = T.crossings(k, a / 10); assert.equal(c.reduce((t, [, e]) => t + e, 0), s); for (const [x] of c) assert.ok(Math.abs(T.wave(k, a / 10, x)) < 1e-3); }
  for (const [k, d] of [['p', 1], ['q', 1], ['r', 2]]) { let M = T.TABLES[k]; assert.equal(Math.abs(T.det(M)), d); for (const [i, s] of [[0, 1], [1, -1], [0, -1]]) { M = T.slide(M, i, s); assert.equal(Math.abs(T.det(M)), d); } }
  const go = (k, L) => L.reduce((M, [i, s]) => T.slide(M, i, s), T.TABLES[k]); assert.ok(T.cancelled(go('p', [[0, -1], [1, -1]]))); assert.ok(T.cancelled(go('q', [[1, -1], [0, -1], [0, -1], [1, -1]])));
  // Units: the known products, and the sum of the coefficients is always 1.
  assert.deepEqual(T.product(5, [1, 2]), [1, 0, 0, 0, 0]); assert.deepEqual(T.product(7, [1, 2, 3]), [1, 0, 0, 0, 0, 0, 0]);
  for (let n = 3; n <= 8; n++) for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) assert.equal(T.product(n, [a, b]).reduce((x, y) => x + y, 0), 1);
  // Surgery keeps duality and the Euler characteristic up to the usual change, and never removes the form E8.
  const run = (c, L) => L.reduce((K, k) => { const R = T.kill(c, K, k); assert.ok(Array.isArray(R), String(R)); assert.deepEqual(R, [...R].reverse()); return R; }, T.KERNELS[c].K), sum = (K) => K.reduce((a, b) => a + b, 0);
  assert.equal(sum(run('a', [2, 3, 3])), 0); assert.equal(sum(run('b', [2, 3, 4])), 0); assert.equal(typeof T.kill('e', T.KERNELS.e.K, 4), 'string'); assert.equal(sum(run('e', [3, 4])), 8);
  for (let i = 0; i < 16; i++) { const v = [i & 1, (i >> 1) & 1, (i >> 2) & 1, i >> 3], n = T.values(v).flat().filter(Boolean).length; assert.equal(n, T.arf(v) ? 10 : 6); }
  for (let k = 0; k < 28; k++) { let m = 1; while ((m * k) % 28) m++; assert.equal(T.order(k), m); }
});

test('Positivity: allowed poles, maps, the ample cone, polygons, peaks, cohomology of projective space', () => {
  const T = AMPLE;
  for (let a = -3; a <= 4; a++) for (let b = -3; b <= 4; b++) assert.equal(T.allowed(a, b).length, Math.max(0, a + b + 1));
  for (const k of ['p', 'n', 'c']) for (const t of [-1.3, 0, 0.4, 1]) { const e = 1e-6, a = T.MAPS[k](t + e), b = T.MAPS[k](t - e), v = T.SPEED[k](t); for (const i of [0, 1]) assert.ok(Math.abs((a[i] - b[i]) / (2 * e) - v[i]) < 1e-6); }
  assert.ok(Math.hypot(...T.MAPS.n(1)) < 1e-12 && Math.hypot(...T.MAPS.n(-1)) < 1e-12); assert.equal(Math.hypot(...T.SPEED.c(0)), 0);
  for (let a = -3; a <= 4; a++) for (let b = -3; b <= 4; b++) { const m = T.meet(a, b); assert.equal(m.E > 0 && m.F > 0 && m.sq > 0, a > b && b > 0); }
  // Sections of m(aH - bE): the count by the formula for degrees, and the growth like half of the self-intersection.
  const tri = (n) => ((n + 1) * (n + 2)) / 2; for (let a = 1; a <= 3; a++) for (let b = 0; b <= a; b++) { for (let m = 1; m <= 4; m++) assert.equal(T.sections(a, b, m).length, tri(m * a) - (b ? tri(m * b - 1) : 0)); assert.ok(Math.abs(T.sections(a, b, 60).length / 3600 - (a * a - b * b) / 2) < 0.1); }
  assert.equal(T.sections(2, 1, 2).length, 12); assert.equal(T.sections(1, 2, 3).length, 0);
  for (const [m, k] of [[4, 2], [8, 2], [18, 9], [6, 0]]) { let best = 0; for (let i = 0; i <= 1000; i++) best = Math.max(best, T.peak(m, k, (i * Math.PI) / 1000)); assert.ok(best <= 1 + 1e-9 && best > 0.999); }
  assert.ok(Math.abs(T.peak(4, 2, Math.PI / 3) - 9 / 16) < 1e-12); assert.ok(T.peak(18, 9, Math.PI / 3) < 0.1 && T.peak(16, 8, Math.PI / 3) > 0.1);
  // Serre duality and the Euler characteristic, which is a polynomial in d.
  for (const n of [1, 2, 3]) for (let d = -8; d <= 4; d++) { const h = T.cohomology(n, d); assert.equal(h.hn, T.cohomology(n, -n - 1 - d).h0); let p = 1; for (let i = 1; i <= n; i++) p *= (d + i) / i; assert.ok(Math.abs(h.h0 + (-1) ** n * h.hn - p) < 1e-9); }
});

test('Positive characteristic: p-th powers, cubics over finite fields, Cartier, Fedder, Artin-Schreier, singular fibres', () => {
  const T = CHARP, mod = (a, p) => ((a % p) + p) % p;
  for (const p of [2, 3, 5]) for (let n = 0; n < 12; n++) { const [a, r] = T.parts(n, p); assert.equal(p * a + r, n); assert.ok(r >= 0 && r < p); }
  // The coefficient of x^(p-1) is p + 1 - N modulo p, and a smooth curve is not split exactly if N = p + 1.
  for (const p of [5, 7, 11, 13]) for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { const c = T.cubic(p, a, b); assert.equal(mod(c.trace, p), c.hasse); if (c.smooth) { assert.ok(c.trace ** 2 <= 4 * p); assert.equal(c.hasse === 0, c.trace === 0); } }
  assert.equal(T.cubic(5, 0, 1).points.length, 5); assert.equal(T.cubic(7, 1, 1).points.length, 4);
  for (const p of [2, 3, 5]) for (let n = 0; n < 15; n++) { const { c, m } = T.cartier(n, p); if (c === null) assert.equal(p * (m + 1) - 1, n); else assert.equal((c * (n + 1)) % p, 1); }
  // Fedder's test for x^a + y^b + z^c: never for a sum below 1, for a sum of 1 exactly if a, b, c divide p - 1.
  const split = (e, p) => T.terms(e, p).some((z) => z.fits); for (const p of [2, 3, 5, 7, 11, 13]) for (let a = 2; a <= 4; a++) for (let b = 2; b <= 5; b++) for (let c = 2; c <= 7; c++) { const s = b * c + a * c + a * b - a * b * c; if (s < 0) assert.ok(!split([a, b, c], p)); if (s === 0) assert.equal(split([a, b, c], p), [a, b, c].every((e) => (p - 1) % e === 0)); }
  assert.deepEqual([2, 3, 5, 7, 11, 13].map((p) => split([2, 3, 5], p)), [false, false, false, true, true, true]);
  for (const [p, m, g] of [[3, 2, 1], [3, 4, 3], [7, 2, 3], [2, 7, 3], [3, 3, 0], [3, 6, 1], [2, 8, 0], [5, 3, 4]]) assert.equal(T.cover(p, m, 0).genus, g);
  for (const p of [2, 3, 5, 7]) for (let c = 0; c < p; c++) for (const [x, o] of T.cover(p, 2, c).over.entries()) { assert.ok(o.length === 0 || o.length === p); for (const y of o) assert.equal(mod(y ** p - y - x * x - c, p), 0); }
  for (const p of [2, 3, 5, 7]) for (let t = 0; t < p; t++) assert.equal(T.fibre(p, t).bad.length, p < 5 || t === 0 ? 1 : 0); assert.equal(T.fibre(7, 1).all.length, 11);
});

test('Etale fundamental group: loops on covers, compatible positions, symmetries of roots, Frobenius, covers of a torus', () => {
  const T = SHEETS;
  assert.deepEqual(T.walk('A', 'ab'), [2, 0, 1]); assert.deepEqual(T.walk('A', 'ababab'), [0, 1, 2]); for (const w of ['a', 'ab', 'bba', 'abab']) assert.equal(T.walk('C', w)[2], 2);
  let found = 0; for (let r = 0; r < 4; r++) for (let s = 0; s < 6; s++) { const L = [...Array(12).keys()].filter((t) => T.fits(r, s, t).every(Boolean)); assert.equal(L.length, r % 2 === s % 2 ? 1 : 0); found += L.length; } assert.equal(found, 12);
  for (let k = 0; k < 4; k++) for (const e of [1, -1]) { assert.equal(new Set([0, 1, 2, 3].map((j) => T.move(k, e, j))).size, 4); for (let j = 0; j < 4; j++) assert.equal((T.move(k, e, j) + 2) % 4, T.move(k, e, (j + 2) % 4)); }
  // The kind of the permutation from the roots, against the order of x -> x^p on F_p[x]/(f).
  for (const k of ['u', 'v', 'w']) for (const p of T.PRIMES) { const { a, b } = T.CUBICS[k], m = (z) => ((z % p) + p) % p, { type, roots } = T.frob(k, p); if (!type) continue;
    const mul = (x, y) => { const c = [0, 0, 0, 0, 0]; x.forEach((s, i) => y.forEach((t, j) => { c[i + j] = m(c[i + j] + s * t); })); for (const i of [4, 3]) { c[i - 2] = m(c[i - 2] - a * c[i]); c[i - 3] = m(c[i - 3] - b * c[i]); } return c.slice(0, 3); };
    const pow = (x, n) => { let r = [1, 0, 0]; for (let i = 0; i < n; i++) r = mul(r, x); return r; }; let x = [0, 1, 0], n = 0; do { x = pow(x, p); n++; } while (x.join() !== '0,1,0'); assert.equal(n, type); if (k === 'w') assert.notEqual(type, 2); assert.equal(roots.length, [0, 3, 1, 0][type]); }
  assert.deepEqual(T.PRIMES.filter((p) => T.frob('v', p).type === 0), [23]); assert.deepEqual(T.PRIMES.filter((p) => T.frob('u', p).type === 1), [31, 43]);
  // The number of subgroups of index n is the sum of the divisors of n, and n times every point lies in each of them.
  for (const [n, s] of [[2, 3], [3, 4], [4, 7], [6, 12]]) { let c = 0, cyc = 0; for (let a = 1; a <= n; a++) if (n % a === 0) for (let b = 0; b < a; b++) { const L = T.sub(a, b, n / a); c++; if (L.g === 1) cyc++; assert.equal(L.g * L.h, n); let inside = 0; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { if (L.has(x, y)) inside++; assert.ok(L.has(n * x, n * y)); } assert.equal(inside, n); } assert.equal(c, s); if (n === 4) assert.equal(cyc, 6); }
});

test('Moonshine: coefficients of J, sums of dimensions and traces, the product of Borcherds, replication, supersingular values', () => {
  const T = MOONSHINE;
  assert.deepEqual([-1, 0, 1, 2, 3, 4, 5].map(T.c), [1n, 0n, 196884n, 21493760n, 864299970n, 20245856256n, 333202640600n]); assert.equal(T.c(4), T.c(3) + (T.c(1) ** 2n - T.c(1)) / 2n);
  for (let n = 1; n <= 12; n++) { const q = T.guess(n) / Number(T.c(n)); assert.ok(q > 1 && Math.abs(q * (1 - 3 / (32 * Math.PI * Math.sqrt(n))) - 1) < 0.002); assert.equal(q < 1.01, n >= 10); }
  assert.ok(Math.abs(Object.entries(T.ORDER).reduce((s, [p, e]) => s + e * Math.log10(+p), 0) - 53.907) < 0.001);
  for (const [n, m] of [[1, [1, 0, 0]], [2, [1, 1, 0]], [3, [2, 1, 1]]]) { const r = T.split(n, m); assert.equal(r.one, n === 3 ? 2 : 1); assert.equal(r.trace, T.SERIES[n - 1]); }
  let right = 0; for (let b = 0; b <= 109; b++) for (const a of [0, 1]) { const r = T.split(2, [b, a, 0]); if (r.one >= 0 && r.trace === T.SERIES[1]) right++; } assert.equal(right, 1);
  // With all factors only the terms of J(p) - J(q) are left.
  const f = T.product(4, 4); for (const a of [1, 2, 3]) for (const b of [1, 2, 3]) assert.equal(f(a, b), 0n); for (const a of [-1, 1, 2, 3]) { assert.equal(f(a, 0), T.c(a)); assert.equal(f(0, a), -T.c(a)); } assert.notEqual(T.product(3, 4)(3, 1), 0n); assert.equal(T.product(2, 3)(1, 2), 0n);
  for (const k of Object.keys(T.CLASSES)) for (let n = -2; n <= 6; n++) assert.equal(T.square(k, 0, -2 * T.series(k, 1), n), n === -2 ? 1 : n < 1 ? 0 : T.hecke(k, n));
  for (const p of T.PRIMES) { const o = T.ogg(p); assert.equal((o.all - o.inside.length) % 2, 0); assert.equal(o.all === o.inside.length, p in T.ORDER, `p = ${p}`); }
  for (const n of [3, 4, 6]) for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { let z = [x, y]; for (let i = 0; i < 4; i++) z = T.act('S', z, n); assert.deepEqual(z, [x, y]); for (let i = 0; i < 3; i++) z = T.act('T', T.act('S', z, n), n); assert.ok([[x, y], [(n - x) % n, (n - y) % n]].some((w) => w.join() === z.join())); }
});

test('Galois cohomology: quotients, torsors, sums of two squares, conics, values at the places, symbols, a hidden obstruction', () => {
  const D = DESCENT, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), some = whole(-15, 15).filter(Boolean);
  assert.deepEqual(D.turn(2, 1), [3, 4, 5]); assert.deepEqual(D.turn(0, 2), [-1, 0, 1]); for (const a of whole(-3, 3)) for (const b of whole(-3, 3)) if (a || b) { const [x, y, n] = D.turn(a, b); assert.equal(x * x + y * y, n * n); assert.notEqual(x, y); }
  const sizes = (n, a) => D.parts(n, a).map((g) => g.length).join(''); assert.deepEqual([[4, 1], [4, 16], [4, 4], [4, -4], [4, 2], [3, 8], [6, 1], [6, 64], [6, -27]].map(([n, a]) => sizes(n, a)), ['112', '112', '22', '22', '4', '12', '1122', '1122', '222']);
  assert.deepEqual(D.squares(25), [[5, 0], [4, 3]]); for (const d of whole(2, 30)) if (d % 4 === 3) assert.equal(D.squares(d).length, 0);
  // A conic has a rational point exactly if no place forbids it, and the number of places that forbid it is even.
  for (const a of some) for (const b of some) { assert.equal(D.bad(a, b).length % 2, 0); if (Math.abs(a) < 8 && Math.abs(b) < 8) assert.equal(D.rational(a, b, 12).length > 0, D.bad(a, b).length === 0, `${a}, ${b}`); }
  assert.deepEqual(D.bad(-1, -1), [0, 2]); assert.deepEqual(D.bad(3, 3), [2, 3]); assert.deepEqual(D.bad(-10, -3), [0, 2, 3, 5]);
  for (const p of [3, 5, 7, 13]) { const c = D.classes(p); for (const x of c) { assert.equal(c.some((y) => D.symbol(x, y, p) < 0), x !== 1); assert.equal(D.symbol(x, x, p), D.symbol(x, -1, p)); } }
  for (const n of whole(1, 5)) for (const m of whole(0, 12)) { const M = D.missing(m, n), [f] = D.factors(m, n); assert.ok(M.length > 0 && M.length < 5); for (const p of [0, 2, 3, 5, 7, 11, 13]) if (!M.includes(p)) assert.equal(D.symbol(f, -1, p), p === 2 ? -1 : 1); }
});

test('Vertex operator algebras: formal series, the free boson, partial sums, the Kac determinant, characters, the moonshine pieces, fusion', () => {
  const V = VERTEX, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), box = whole(-4, 3);
  for (const k of [1, 2, 3]) for (const N of whole(0, 4)) assert.equal(box.every((i) => box.every((j) => V.rest(N, k, i, j) === 0)), N >= k); assert.equal(V.term('z', 2, -4, 2), 3); assert.equal(V.rest(0, 1, 2, -3), 1);
  const x = { c: 1, e: [3, 1, 0] }; for (const m of [1, 2, 3]) for (const n of [1, 2, 3]) { const a = V.mode(m, V.mode(-n, x)), b = V.mode(-n, V.mode(m, x)); assert.equal(a.c - (b.c || 0), m === n ? m : 0); } assert.equal(V.degree(x), 5); assert.deepEqual(V.mode(-1, V.mode(2, V.mode(2, x))), { c: 0, e: [0, 0, 0] });
  assert.ok(Math.abs(V.partial('z', 3, 1, 40) - 1 / 4) < 1e-12); assert.ok(Math.abs(V.partial('w', 1, 3, 40) - 1 / 4) < 1e-12);
  assert.equal(V.kac(0.5, 0.5), 0); assert.equal(V.kac(0.5, 1 / 16), 0); for (const c of [1.1, 5, 12, 24.9]) for (const h of whole(1, 40)) assert.ok(V.kac(c, h / 16) > 0);
  assert.deepEqual(V.colors(1).slice(0, 8), [1, 1, 2, 3, 5, 7, 11, 15]); assert.deepEqual([V.STATES['8'][1], V.STATES['8'][2], V.STATES['16'][1]], [248, 4124, 496]);
  for (const t of [0.6, 0.8]) { for (const r of ['8', '16']) assert.ok(Math.abs(V.chi(r, +r, t) / V.chi(r, +r, 1 / t) - 1) < 1e-9); assert.ok(Math.abs(V.chi('1', 1, t) / V.chi('1', 1, 1 / t) - Math.sqrt(t)) < 1e-9); }
  assert.deepEqual([1, 2].map((i) => V.PIECES.p[i] + V.PIECES.m[i]), [24, 196884]); assert.deepEqual([1, 2].map((i) => V.PIECES.p[i] + V.PIECES.t[i]), [0, 196884]); assert.equal(V.colors(24)[2] + 196560, 196884);
  assert.deepEqual(V.fuse('s', V.fuse('s', [1, 0, 0])), [1, 1, 0]); assert.deepEqual(V.fuse('e', V.fuse('s', [0, 1, 0])), [0, 0, 1]);
});

test('Birational geometry: plurigenera, the cone of curves, contractions, flips, discrepancies, links', () => {
  const M = MORI, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const m of whole(1, 6)) { assert.equal(M.genera(2, 4, m), 1); assert.equal(M.genera(2, 3, m), 0); assert.equal(M.genera(1, 4, m), m === 1 ? 3 : 4 * (2 * m - 1) / 2); assert.equal(M.genera(2, 5, m), m === 1 ? 4 : (5 * m * (m - 1)) / 2 + 5); } assert.equal(M.kodaira(3, 5), 0);
  for (const [a, b, c] of [[0, -1, 0], [0, 0, -1], [1, 1, 1]]) { const x = M.curve(a, b, c); assert.deepEqual([x.sq, x.K, x.genus], [-1, -1, 0]); assert.deepEqual([...x.at].sort(), [0, 0, 1]); } assert.equal(M.curve(3, 0, 0).genus, 1);
  for (const a of whole(0, 3)) for (const b of whole(-1, 3)) for (const c of whole(-1, 3)) { const x = M.curve(a, b, c); assert.equal(x.at.reduce((s, t) => s + t, 0) + x.K, 0); }
  const ends = new Set(), walk = (L) => { assert.ok(Math.min(...L) >= -1); assert.equal(L.reduce((s, x) => s + x, 0), 12 - 3 * L.length); let moved = false; L.forEach((x, i) => { if (x === -1) { moved = true; walk(M.contract(L, i)); } }); if (!moved) ends.add(L.join()); }; walk([-1, -1, -1, -1, -1, -1]); assert.deepEqual([...ends].sort(), ['0,0,0,0', '1,1,1']);
  for (const a of whole(1, 5)) for (const b of whole(1, 5)) { const [x, y] = M.flip(a, b); assert.ok(a === b ? x === 0 && y === 0 : x * y < 0); }
  const lct = { l: 12, n: 12, c: 10, t: 8 }; for (const k of Object.keys(lct)) for (const c of whole(0, 15)) assert.equal(Math.min(...M.discrepancies(k, c)) >= -1 - 1e-9, c <= lct[k]);
  let at = new Set([-1]); for (const s of whole(1, 6)) { at = new Set([...at].flatMap((n) => ['p', 'u', 'd'].map((x) => M.link(x, n)).filter((m) => m !== n))); assert.equal(at.has(3), s > 2 && s % 2 === 1); assert.equal(at.has(0), s % 2 === 0); }
});

test('Geometric invariant theory: generators, stable points, the hull criterion, shortest vectors, walls, balanced points', () => {
  const M = STABLE, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  assert.deepEqual([0, 1, 4].map((b) => M.generators(5, b).length), [2, 6, 3]); for (const n of whole(2, 7)) for (const b of whole(0, 6)) { const G = M.generators(n, b); assert.ok(G.every(([i, j]) => i + j <= n && (i + b * j) % n === 0)); assert.ok(G.length >= 2 && G.length <= n + 1); }
  for (let s = 1; s < 16; s++) { const W = [-2, -1, 0, 1].filter((_, i) => (s >> i) & 1); const c = W.includes(0), v = c || (W.includes(1) && (W.includes(-1) || W.includes(-2))); assert.equal(M.stable(W) > 0, v); }
  const K = Object.values(M.WEIGHTS); for (let s = 1; s < 32; s++) { const W = K.filter((_, i) => (s >> i) & 1), least = Math.max(...whole(0, 719).map((i) => { const t = (i * Math.PI) / 360; return Math.min(...W.map(([x, y]) => x * Math.cos(t) + y * Math.sin(t))); })); assert.equal(M.hull(W) === 0, least > 1e-6); if (M.hull(W) === 2) assert.ok(least < -1e-3); }
  for (const x of [1, 2, 4]) for (const y of [1, 2, 4]) { const k = 2 * Math.log2(y / x) / 2; assert.ok(Math.abs(M.size(x, y, k) - 2 * x * y) < 1e-9); assert.ok(whole(-6, 6).every((j) => M.size(x, y, j) >= 2 * x * y - 1e-9)); }
  for (const u of whole(1, 7)) for (const v of whole(1, 7)) assert.equal(M.polygon(u, v).length, u >= 6 && v >= 6 ? 3 : u >= 6 || v >= 6 || u + v <= 6 ? 4 : 5);
  const near = (k) => Math.min(...whole(0, 23).flatMap((q) => whole(0, 9).map((r) => Math.hypot(...M.center(k, 15 * q, r / 10))))); assert.ok(near('f') < 0.15 && near('p') < 0.15 && near('t') >= 0.2); for (const t of [0, 50, 200]) assert.ok(Math.abs(Math.hypot(...M.move(t, 40, 0.7)) - 1) < 1e-12);
});

test('Ergodic theory: preimages, return times, time averages, mixing, entropy, equidistribution', () => {
  const M = AVERAGE, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), len = (Q) => Q.reduce((s, [a, b]) => s + b - a, 0), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  const T = { d: (x) => (2 * x) % 1, r: (x) => (x + 5 / 16) % 1, l: (x) => 4 * x * (1 - x) }; for (const a of whole(0, 15)) for (const w of whole(1, 16 - a)) { const [p, q] = [a / 16, (a + w) / 16]; for (const k of ['d', 'r']) near(len(M.before(k, p, q)), q - p); for (const k of Object.keys(T)) for (const [x, y] of M.before(k, p, q)) if (y - x > 1e-9) for (const t of [0.01, 0.5, 0.99]) { const z = T[k](x + t * (y - x)); assert.ok(z > p - 1e-9 && z < q + 1e-9); } } near(len(M.before('l', 7 / 16, 15 / 16)), 0.5);
  for (const m of whole(2, 6)) { const n = 4000, R = whole(0, n - 1).map((i) => M.back(((i + 0.5) / n) * (m / 24), m / 24)), S = [...new Set(R)].sort((a, b) => a - b); assert.ok(S.length <= 3); if (S.length === 3) assert.equal(S[0] + S[1], S[2]); near(R.reduce((s, x) => s + x, 0) / n, 24 / m, 0.02); }
  for (const i of whole(0, 19)) { const x = (i + 0.5) / 20, end = (k, N) => M.shares(M.TURN[k], x, N)[N - 1]; near(end('r', 5000), i % 4 < 2 ? 0.6 : 0.4); near(end('n', 100), i % 4 < 2 ? 0.6 : 0.4, 0.031); near(end('n', 5000), 0.5, 0.01); near(end('i', 5000), 0.5, 0.01); }
  for (const n of whole(0, 7)) { assert.ok(Math.abs(M.overlap('d', n) - 1 / 6) <= 2 ** -(n + 1) / 1 + 1e-12); near(len(M.pieces('d', n)), 0.5); near(len(M.pieces('r', n)), 0.5); } assert.equal(M.overlap('r', 4), 0);
  for (const n of whole(1, 10)) { near(M.bits('d', n), n); assert.equal(M.cuts('r', n).length - 1, 2 * n); assert.ok(M.bits('r', n) <= Math.log2(2 * n) + 1e-9); }
  for (const N of M.LONG) for (const k of ['s', 'q', 'l']) near(M.spread(k, N).bars.reduce((s, x) => s + x, 0), 10); near(M.spread('l', 5000).mean, 1 / Math.hypot(1, (2 * Math.PI) / Math.LN10), 0.01); assert.ok(M.spread('s', 5000).mean < 1e-3);
});

test('Arithmetic statistics: cubic fields, class groups, ranks, samples of curves, polynomials, zeros', () => {
  const M = CENSUS, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), zeta3 = whole(1, 4000).reduce((s, n) => s + n ** -3, 0);
  near(M.cubic('r', 1)[0], 1 / (12 * zeta3), 1e-6); near(M.cubic('c', 1)[0], 1 / (4 * zeta3), 1e-6); near(M.cubic('c', 1)[1] / M.cubic('r', 1)[1], Math.sqrt(3), 1e-3); for (const k of ['r', 'c']) for (const i of whole(2, 6)) { const X = 10 ** (i + 2), [m, s] = M.cubic(k, X); assert.ok(M.CUBIC[k][i] < m); assert.ok(Math.abs(m + s - M.CUBIC[k][i]) < 0.03 * M.CUBIC[k][i]); }
  // the class groups of the fields with |d| ≤ 1000, by reduced forms
  const fund = (d) => { const m = d % 4 === 0 ? d / 4 : d; return (d % 4 === 3 || (d % 4 === 0 && m % 4 !== 3 && m % 4 !== 0)) && whole(2, 32).every((q) => m % (q * q)); }, h = (d) => { let n = 0; for (let b = d % 2; 3 * b * b <= d; b += 2) { const q = (b * b + d) / 4; for (let a = Math.max(b, 1); a * a <= q; a++) if (q % a === 0) n += b && a !== b && a * a !== q ? 2 : 1; } return n; }, H = whole(3, 1000).filter(fund).map(h); assert.equal(H.length, 305); for (const p of [3, 5, 7]) assert.equal(H.filter((n) => n % p).length, M.CLASS[p][1][0]);
  for (const p of [3, 5, 7]) { const Q = M.predicted(p); near(Q.reduce((s, x) => s + x, 0), 1); assert.ok(Q.every((x) => x > 0)); assert.ok(M.CLASS[p].every((r, i, L) => r[5] < 2 && (!i || r[5] > L[i - 1][5]))); }
  for (const l of [2, 3, 5]) for (const x of whole(0, 20)) for (const y of whole(0, 20 - x)) { const [m, r] = M.ranks(l, x, y); if (l === 5 && m <= 6 + 1e-9) assert.ok(r <= 1.05 + 1e-9); near(m, (20 - x - y + x * l + y * l * l) / 20); }
  const C = M.curves(), E = C.filter((c) => c.H <= 1000); assert.equal(E.length, 166); assert.ok(E.filter((c) => c.root).length / 166 > 0.2); const S = C.filter((c) => c.H <= 3163); assert.ok(S.filter((c) => c.root).length / S.length < 0.2);
  for (const [q, n] of [[2, 2], [2, 5], [3, 2], [3, 4], [5, 2], [5, 3]]) assert.equal(M.squarefree(q, n).filter(Boolean).length, q ** n - q ** (n - 1)); assert.equal(M.squarefree(5, 1).filter(Boolean).length, 5);
  near(M.density('s', 0), 0); near(M.density('e', 0), 2); near(M.zeros('s', 2) + M.zeros('e', 2), 4); near(M.zeros('o', 1), 1 + M.zeros('s', 1)); assert.ok(whole(0, 200).every((i) => M.density('s', i / 100) < 1.23));
});

test('Zeta values: the product of the sine, even and negative numbers, distances of fractions from ζ(3), the mirror, pairs, Mahler measure', () => {
  const M = ZETAS, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), pi = Math.PI;
  near(M.product(0.5, 4000), 2 / pi, 1e-4); for (const x of [1, 2, 3]) assert.equal(M.product(x, 3) + 0, 0); assert.ok(pi ** 2 / 6 - M.partial(2, 10) < 0.1 && pi ** 2 / 6 - M.partial(2, 9) > 0.1); assert.ok(pi ** 2 / M.partial(2, 8) < 6.5 && pi ** 2 / M.partial(2, 7) > 6.5);
  for (const [s, v] of [[2, pi ** 2 / 6], [4, pi ** 4 / 90], [6, pi ** 6 / 945], [8, pi ** 8 / 9450], [3, 1.2020569031595942], [0, -1 / 2], [-1, -1 / 12], [-2, 0], [-3, 1 / 120], [-4, 0], [0.5, -1.4603545088]]) near(M.zeta(s), v, 1e-9);
  assert.equal(M.LCM[10], 2520); near(M.distance('p', 1)[1], 0.2020569, 1e-6); for (const n of whole(1, 16)) { assert.ok(M.distance('p', n)[1] > 0.2); assert.equal(M.distance('p', n)[1] < 1, n <= 2); assert.equal(M.distance('a', n)[1] < 0.001, n >= 4); assert.ok(M.distance('a', n)[1] > 0); } assert.deepEqual([1, 2, 3].map((n) => M.distance('a', n)[0] / (2 * M.LCM[n] ** 3)), [5, 73, 1445]);
  near(M.gamma(0.5), Math.sqrt(pi)); near(M.gamma(-0.5), -2 * Math.sqrt(pi)); near(M.gamma(5), 24, 1e-7); assert.equal(M.gamma(-1), Infinity); for (const s of [-3.5, -3, -1.5, -1, 0.5]) near(M.factor(s) * M.zeta(s), M.xi(1 - s), 1e-8); near(M.xi(2), pi / 6); for (const i of whole(-9, 11)) if (i && i !== 2) assert.ok(i / 2 > 0 && i / 2 < 1 ? M.xi(i / 2) < 0 : M.xi(i / 2) > 0);
  for (const a of [2, 3, 4]) for (const b of [2, 3, 4]) for (const N of whole(2, 12)) { const t = M.pieces(a, b, N); near(t[0] + t[1] + t[2], M.partial(a, N) * M.partial(b, N)); near(t[1], M.partial(a + b, N)); assert.equal(Math.abs(t[0] - t[2]) < 1e-12, a === b); assert.equal(t[0] + t[2] > t[1], a === 2 && b === 2 && N >= 6); }
  const L = whole(0, 20000).reduce((s, k) => s + 1 / (3 * k + 1) ** 2 - 1 / (3 * k + 2) ** 2, 0); near(M.mahler(1), ((3 * Math.sqrt(3)) / (4 * pi)) * L, 1e-6); near(M.mahler(0), 0); for (const i of whole(1, 12)) if (i >= 8) near(M.mahler(i / 4), Math.log(i / 4), 1e-6); else assert.ok(M.mahler(i / 4) > Math.max(0, Math.log(i / 4)) + 1e-3);
});

test('Motives: comparisons, fixed points, traces of the Frobenius, periods, self-intersections', () => {
  const M = MOTIVES, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  assert.equal(Object.keys(M.OVER).length, 6); assert.deepEqual(Object.entries(M.OVER).filter(([, v]) => v === 'ℚ'), []);
  for (const n of whole(-4, 6)) if (n !== 1) { const F = M.fixed(n); assert.equal(F.length, 1 - 2 * n + n * n); assert.ok(F.every(([x, y]) => [x, y].every((t) => Math.abs((n - 1) * t - Math.round((n - 1) * t)) < 1e-9))); }
  assert.equal(M.PRIMES.length, 38); const points = (a, b, p) => { let c = 1; for (const x of whole(0, p - 1)) for (const y of whole(0, p - 1)) if ((y * y - x * x * x - a * x - b) % p === 0) c++; return c; }; for (const k of ['c', 'g']) for (const p of [5, 7, 11, 13, 29]) assert.equal(M.trace(k, p) + 0, p + 1 - points(...M.CURVE[k], p));
  for (const k of ['c', 'g']) for (const p of M.PRIMES) assert.ok(Math.abs(M.trace(k, p)) < 2 * Math.sqrt(p)); assert.ok(M.PRIMES.every((p) => (M.trace('c', p) + 0 === 0) === (p % 4 === 3))); assert.equal(M.PRIMES.slice(0, 15).filter((p) => !M.trace('g', p)).length, 1);
  for (const i of whole(1, 19)) near(M.legendre(i / 20), Math.PI / 2, 1e-12); const [K, E] = M.elliptic(0.3), n = 20000; let k = 0, e = 0; for (const i of whole(0, n - 1)) { const w = Math.sqrt(1 - 0.3 * Math.sin(((i + 0.5) * Math.PI) / (2 * n)) ** 2); k += 1 / w; e += w; } near(K, (k * Math.PI) / (2 * n), 1e-8); near(E, (e * Math.PI) / (2 * n), 1e-8);
  for (const x of whole(-3, 3)) for (const y of whole(-3, 3)) for (const z of whole(-3, 3)) { const [d, q] = M.cycle(x, y, z); assert.equal(2 * q + 0, d * d - (x - y) ** 2 - 4 * z * z); if (d === 0 && (x || y || z)) assert.ok(q < 0); }
});

test('Several complex variables: slices, the Levi form, a solution of the equation, continuation, compact sets, monomials', () => {
  const D = DOMAIN, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  for (const x of whole(0, 19)) for (const r of whole(2, 18)) { assert.equal(D.slice('r', x / 20, r / 20), r / 20); assert.equal(D.slice('s', x / 20, r / 20) === 0, x > r); }
  for (const A of whole(-1, 4)) for (const B of whole(-1, 4)) for (const C of whole(-3, 3)) { const m = D.smallest(A, B, C), L = whole(0, 3600).map((i) => D.levi(A, B, C, (i * Math.PI) / 3600)); near(m, Math.min(...L), 1e-4); assert.equal(m > -1e-9, A >= 0 && B >= 0 && A * B >= C * C); }
  for (const r of [0.4, 1.2, 3]) { let s = 0; for (const i of whole(0, 9999)) { const t = ((i + 0.5) * r) / 10000; s += (2 * t * Math.exp(-t * t) * r) / 10000; } near(s, D.mass(r), 1e-7); assert.ok(D.edge(r) < D.mass(r)); }
  const u = (r) => D.mass(r / 10) / (r / 10); assert.ok(whole(1, 30).every((r) => u(r) <= u(11))); assert.deepEqual(whole(1, 30).filter((r) => D.edge(r / 10) < D.mass(r / 10) / 2)[0], 12); near(D.edge(1e-3) / D.mass(1e-3), 1, 1e-5);
  for (const s of whole(2, 19)) for (const x of whole(1, 19)) for (const y of whole(1, 19)) { const w = D.place(s / 20, x / 20, y / 20); assert.equal(w === 2, x < s || y < s); assert.equal(w > 0, x < s || y < s || x * y < 20 * s); }
  for (const s of whole(2, 19)) assert.equal(D.place(s / 20, Math.sqrt(s / 20) - 1e-4, Math.sqrt(s / 20) - 1e-4), 1);
  for (const k of ['a', 'b', 'c']) for (const c of whole(1, 16)) { let top = 0; for (const i of whole(0, 199)) for (const j of whole(0, 199)) { const x = i / 200, y = j / 200; if (x * x + y * y < 1 && D.RHO[k](x, y) <= c / 4) top = Math.max(top, Math.hypot(x, y)); } assert.equal(D.compact(k, c / 4), top < 0.99); }
  for (const i of whole(-4, 4)) for (const j of whole(-4, 4)) assert.equal(D.part(i, j) === '', i < 0 && j < 0);
});

test('Complex multiplication: multipliers, classes of lattices, roots modulo 4N, primes and zeros, types, almost whole numbers', () => {
  const C = CMULT, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), mod = (a, n) => ((a % n) + n) % n, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  for (const [k, [t, N]] of Object.entries(C.TAU)) for (const m of whole(-2, 2)) for (const n of whole(-2, 2)) { const x = t / 2, y = Math.sqrt(N - x * x), [r, s] = C.times(k, m, n), re = m + n * x, im = n * y; near(r + s * x, re * x - im * y); near(s * y, re * y + im * x); near(C.size(k, m, n), re * re + im * im); if (C.inside(k, m, n)) near(C.size(k, m, n), Math.abs(m * s - n * r)); assert.equal(C.inside(k, m, n), n === 0 || (k === 'e' ? n % 2 === 0 : k !== 'g')); }
  assert.equal(C.DISC.length, 52); assert.deepEqual(C.DISC.filter((D) => C.forms(D).length === 1), [-3, -4, -7, -8, -11, -19, -43, -67, -163]); assert.deepEqual(C.DISC.filter((D) => C.forms(D).length === 3).slice(0, 4), [-23, -31, -59, -83]); for (const D of C.DISC) for (const [a, b, c] of C.forms(D)) { assert.equal(b * b - 4 * a * c, D); const y = Math.sqrt(-D) / (2 * a); assert.ok((b * b) / (4 * a * a) + y * y > 1 - 1e-9); }
  const series = (tau) => { const q = Math.exp(-2 * Math.PI * tau[1]) * (tau[0] ? -1 : 1), s = (n, k) => whole(1, n).filter((d) => n % d === 0).reduce((u, d) => u + d ** k, 0); let e = 1, D = q; for (const n of whole(1, 40)) { e += 240 * s(n, 3) * q ** n; D *= (1 - q ** n) ** 24; } return e ** 3 / D; }; for (const d of [3, 4, 7, 8, 11, 19, 43]) near(series([d % 4 === 3 ? 0.5 : 0, Math.sqrt(d) / 2]) / (C.J[d] || 1), C.J[d] ? 1 : 0, 1e-6);
  for (const D of [-3, -4, -7, -8, -11]) for (const N of whole(2, 30)) { const P = whole(2, N).filter((p) => N % p === 0 && whole(2, p - 1).every((d) => p % d)); if (P.some((p) => D % p === 0)) continue; const split = (p) => (p === 2 ? mod(D, 8) === 1 : whole(1, p - 1).some((x) => mod(x * x - D, p) === 0)); assert.equal(C.roots(D, N).length, P.every(split) ? 2 ** P.length : 0, `${D} ${N}`); }
  assert.equal(C.PRIMES.length, 45); for (const p of C.PRIMES) { const a = C.points(1, 6, p).length, b = C.points(2, 3, p).length, split = p === 2 || whole(1, p - 1).some((x) => mod(x * x + 23, p) === 0); assert.equal(C.zeros(p).length, a ? 3 : b ? 0 : 1); assert.ok(!(a && b)); assert.equal(split, a + b > 0); }
  const types = (n) => whole(0, 2 ** ((n - 1) / 2) - 1).map((u) => whole(1, (n - 1) / 2).map((a, i) => ((u >> i) & 1 ? n - a : a))); assert.deepEqual(types(7).filter((F) => C.symmetry(7, F).length).map((F) => F.sort().join('')).sort(), ['124', '356']); assert.equal(types(5).filter((F) => C.symmetry(5, F).length).length, 0);
  assert.equal(C.NEAR.filter((d) => C.gap(d) < 1e-3)[0], 43); assert.deepEqual(C.NEAR.filter((d) => C.gap(d) < 1e-9), [163]); near(Math.exp(Math.PI * Math.sqrt(43)), 884736743.99977, 1e-4);
});

test('Algebraic K-theory: classes of sums, shears, symbols, prime ideals, the groups of the whole numbers', () => {
  const Q = QUILLEN, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), some = whole(-10, 10).filter((a) => a !== 0), mod = (a, n) => ((a % n) + n) % n;
  assert.equal(Q.sum([0, 1, 1]), 0); assert.equal(Q.sum([2, 2, 0]), 2); assert.ok(whole(0, 3).every((n) => Q.sum([n, 1, 0]) === 1));
  const det = ([u, v]) => u[0] * v[1] - u[1] * v[0]; let m = [[2, 3], [1, 2]]; for (const k of ['u-', 'v-', 'u-']) { m = Q.step(k, m); assert.equal(det(m), 1); } assert.deepEqual(m, [[1, 0], [0, 1]]); for (const k of ['u-', 'v+', 'u-']) m = Q.step(k, m); assert.deepEqual(m, [[0, -1], [1, 0]]);
  for (const p of [3, 5, 7]) for (const a of some) for (const b of some) { const t = Q.tame(a, b, p); assert.ok(t >= 1 && t < p); assert.equal(mod(t * Q.tame(b, a, p), p), 1); for (const c of some) assert.equal(Q.tame(a * c, b, p), mod(t * Q.tame(c, b, p), p)); if (a !== 1) assert.equal(Q.tame(a, 1 - a, p), 1); assert.equal(Q.tame(a, -a, p), 1); } assert.equal(Q.tame(5, 3, 5), 2); assert.equal(Q.tame(3, -7, 3), 2); assert.equal(Q.tame(3, -7, 7), 3);
  const norms = [2, 3, 3, 5, 7, 7], all = whole(-6, 6).flatMap((x) => whole(-3, 3).map((y) => [x, y])).filter(([x, y]) => x || y); for (const [x, y] of all) { const v = Q.powers(x, y), w = Q.powers(x, -y); assert.equal(v.reduce((n, k, i) => n * norms[i] ** k, Q.rest(x, y)), x * x + 5 * y * y); assert.deepEqual([w[0], w[2], w[1], w[3], w[5], w[4]], v); if (mod(x + y, 3) === 0 && mod(x, 3)) assert.ok(v[2] > 0 && !v[1]); if (mod(x + 3 * y, 7) === 0 && mod(x, 7)) assert.ok(v[4] > 0 && !v[5]); assert.ok(!(v[0] === 1 && Q.rest(x, y) === 1 && !v.slice(1).some(Boolean))); }
  assert.deepEqual(Q.powers(1, 1), [1, 1, 0, 0, 0, 0]); assert.deepEqual(Q.powers(2, -1), [0, 2, 0, 0, 0, 0]); assert.equal(Q.KZ.length, 24); assert.deepEqual(whole(0, 23).filter((n) => Q.KZ[n][0]), [0, 5, 9, 13, 17, 21]);
  const prime = (p) => p > 1 && whole(2, Math.floor(Math.sqrt(p))).every((d) => p % d), w = (i) => whole(2, i + 1).filter((p) => prime(p) && i % (p - 1) === 0).reduce((n, p) => { let k = p === 2 ? 3 : p, j = i; if (p === 2) j /= 2; while (j % p === 0) { j /= p; k *= p; } return n * (p === 2 ? 2 ** (3 + Math.log2((i / 2) & -(i / 2))) : k); }, 1); for (const n of whole(1, 23).filter((k) => k % 4 === 3)) assert.equal(Q.KZ[n][1], w((n + 1) / 2) * (n % 8 === 3 ? 2 : 1), `K${n}`);
});

test('Langlands program: zeros and coefficients, Euler factors, local signs, points on a curve, symmetric powers', () => {
  const R = RECIPRO, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  assert.equal(R.PRIMES.length, 30); assert.deepEqual(R.F23.slice(1, 9), [1, -1, -1, 0, 0, 1, 0, 1]); assert.deepEqual(R.F11.slice(1, 13), [1, -2, -1, 2, 1, 2, -2, 0, -2, -2, 1, -2]);
  for (const p of R.PRIMES) { if (p !== 23) assert.equal(R.zeros(p).length, R.F23[p] + 1); if (p <= 37 && p !== 11) { const n = R.curve(p).length + 1; assert.equal(n, p + 1 - R.F11[p]); assert.equal(n % 5, 0); } } assert.equal(R.zeros(23).length, 2);
  for (const k of whole(0, 24)) { const t = (k * Math.PI) / 24, c = R.series(t, 7); near(c[2], c[1] ** 2 - 1); near(c[3], c[1] * c[2] - c[1]); for (const n of whole(1, 6)) near(R.power(t, n).reduce((a, x) => a + Math.cos(x), 0), c[n]); }
  assert.ok(R.allowed(0, 1) && !R.allowed(1, 0) && !R.allowed(0, 0) && !R.allowed(0, 2));
  for (const p of R.PRIMES.slice(1)) { const square = (a) => (whole(1, p - 1).some((x) => (x * x - a) % p === 0) ? 1 : -1); assert.equal(R.chi('i', p), square(-1)); assert.equal(R.chi('r', p), square(2)); assert.equal(R.chi('s', p), square(-2)); }
  for (const a of whole(-22, 22).filter(Boolean)) { const s = R.signs(a); assert.equal(s.length, 9); assert.equal(s.reduce((x, y) => x * y), 1); for (const b of whole(-22, 22).filter((x) => x && Math.abs(x * a) < 23)) assert.deepEqual(R.signs(a * b), s.map((x, i) => x * R.signs(b)[i])); }
  assert.ok(R.bound(2, 4) < 1.1 && R.bound(2, 3) > 1.1 && R.bound(7, 6) < 1.2 && R.bound(7, 5) > 1.2);
});

test('Toric varieties: limits, generators, fans, blow-ups, polygons, the number twelve', () => {
  const C = CONES, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  assert.deepEqual(C.limit(2, 1), [1, 0, 0]); assert.deepEqual(C.limit(-1, -1), [0, 1, 1]); assert.deepEqual(C.limit(0, 0), [1, 1, 1]); assert.deepEqual(C.limit(1, -2), [0, 0, 1]);
  for (const a of whole(1, 5)) for (const b of whole(-4, 4)) { if (gcd(a, b) !== 1) continue; const G = C.generators(a, b).sort((u, v) => a * u[0] + b * u[1] - a * v[0] - b * v[1]); assert.equal(G.length === 2, a === 1); for (const i of whole(1, G.length - 1)) assert.equal(Math.abs(C.det(G[i - 1], G[i])), 1); assert.ok(G.some(([x, y]) => x === 1 && y === 0)); assert.ok(G.some(([x, y]) => x === -b && y === a)); }
  const start = [[[1, 0], [0, 1], [-1, -1]], [[1, 0], [0, 1], [-1, 0], [0, -1]], [[1, 0], [0, 1], [-1, 2], [0, -1]]]; assert.deepEqual(C.squares(start[0]), [1, 1, 1]); assert.deepEqual(C.squares(start[1]).map((x) => x + 0), [0, 0, 0, 0]); assert.deepEqual(C.squares(start[2]).map((x) => x + 0), [0, -2, 0, 2]);
  const walk = (R) => { const D = C.squares(R), r = R.length; assert.equal(D.reduce((a, b) => a + b, 0), 12 - 3 * r); R.forEach((v, i) => { const p = R[(i + r - 1) % r], q = R[(i + 1) % r]; assert.equal(C.det(v, q), 1); assert.equal(p[0] + q[0] + D[i] * v[0], 0); assert.equal(p[1] + q[1] + D[i] * v[1], 0); assert.ok(Math.abs(v[0]) <= 9 && Math.abs(v[1]) <= 8); }); if (r < 7) for (const k of whole(0, r - 1)) walk(C.blow(R, k)); }; start.forEach(walk);
  for (const d of whole(1, 6)) for (const e of whole(0, d)) assert.equal(C.sections(d, e).length, ((d + 1) * (d + 2) - e * (e + 1)) / 2);
  let seen = 0; for (const k of whole(0, 255)) { const H = C.hull(C.EIGHT.filter((_, i) => (k >> i) & 1)); if (!C.inside(H)) continue; seen++; const D = C.dual(H); assert.ok(D.flat().every((x) => Number.isInteger(x) && Math.abs(x) <= 2)); assert.equal(C.rim(H) + C.rim(D), 12); } assert.equal(seen, 131);
  assert.equal(C.cones([[1, 0], [0, 1]]).length, 1); assert.equal(C.cones([[1, 0], [0, 1], [-1, -1]]).length, 3); assert.equal(C.cones([[1, 0], [-1, 0]]).length, 0);
});

test('Quantum groups: q-numbers, braids, crystals, Jones polynomials, commuting rows', () => {
  const Q = STRAND, whole = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  for (const k of whole(0, 11)) for (const m of whole(1, 6)) { near(Q.number(m, k), whole(0, m - 1).reduce((s, j) => s + Math.cos((Math.PI * k * (m - 1 - 2 * j)) / 12), 0)); for (const n of whole(m, 6)) near(Q.number(n - m + 1, k) * Q.number(m, k) - Q.number(m + 1, k) * Q.number(n - m, k), Q.number(2 * m - n, k)); } assert.equal(Q.number(3, 4), 0); assert.equal(Q.number(2, 6), 0);
  const op = Q.operator; assert.equal(op([[0, 1], [1, 1], [0, 1]]), op([[1, 1], [0, 1], [1, 1]])); assert.equal(op([[0, 1], [0, -1]]), op([])); assert.equal(op([[1, -1], [1, 1]]), op([])); assert.notEqual(op([[0, 1], [0, 1]]), op([])); assert.notEqual(op([[0, 1], [1, 1]]), op([[1, 1], [0, 1]]));
  const F = (s) => { const out = {}; for (const [w, c] of Object.entries(s)) [0, 1, 2].forEach((i) => { if (w[i] === 'v') { const x = w.slice(0, i) + 'w' + w.slice(i + 1); out[x] = (out[x] ?? 0) + c * [...w.slice(i + 1)].reduce((p, l) => p * (l === 'v' ? 0.5 : 2), 1); } }); return out; }; for (const w of Q.WORDS) for (const i of [0, 1]) for (const d of [1, -1]) { const a = Q.cross(F({ [w]: 1 }), i, d), b = F(Q.cross({ [w]: 1 }, i, d)); for (const x of Q.WORDS) near(a[x] ?? 0, b[x] ?? 0); }
  for (const m of whole(0, 5)) for (const n of whole(0, 5)) { const Z = Q.strings(m, n); assert.equal(new Set(Z.flat().map(String)).size, (m + 1) * (n + 1)); assert.equal(Z.flat().length, (m + 1) * (n + 1)); assert.deepEqual(Z.map((s) => s.length - 1), whole(0, Math.min(m, n)).map((k) => m + n - 2 * k)); for (const s of Z) s.slice(1).forEach(([i, j], t) => assert.deepEqual([i, j], m - s[t][0] > s[t][1] ? [s[t][0] + 1, s[t][1]] : [s[t][0], s[t][1] + 1])); }
  assert.deepEqual(Q.invariant(1), { 0: 1 }); assert.deepEqual(Q.invariant(-1), { 0: 1 }); assert.deepEqual(Q.invariant(3), { '-2': 1, '-6': 1, '-8': -1 }); for (const n of whole(-6, 6)) { const at = (q) => Object.entries(Q.invariant(n)).reduce((s, [e, c]) => s + c * q ** Number(e), 0); near(at(1.3), (1.3 ** (-n) * (1.3 ** 2 + 1 + 1.3 ** -2) + (-1) ** n * 1.3 ** (-3 * n)) / (1.3 + 1 / 1.3)); if (n % 2) near(at(1), 1); if (n % 2 && Math.abs(n) > 1) assert.ok(Object.keys(Q.invariant(n)).length > 1); }
  const A = Q.row(1, 1, 1); for (const a of whole(1, 8)) for (const b of whole(1, 8)) assert.equal(Q.gap(A, Q.row(a, b, 7)) === 0, a * a + b * b - 49 === a * b, `${a} ${b}`);
});

test('Microlocal analysis: probes at an edge, symbols, rays, characteristic directions, fronts, visible edges', () => {
  const M = COVEC, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), RS = [8, 16, 32, 64, 128];
  for (const v of whole(0, 8)) for (const t of whole(0, 12)) { const slow = M.probe((v - 4) / 4, (t * Math.PI) / 12, 128) > 0.05; assert.equal(slow, v > 0 && v < 8 && t % 12 === 0, `${v} ${t}`); }
  assert.equal(M.bump(1), 0); near(M.bump(0), 1); assert.equal(M.wave(1, 3), 0);
  near(M.SYMBOLS.d(3), 9); near(M.SYMBOLS.e(3), 10); near(M.SYMBOLS.r(3) ** 2, 10); near(M.SYMBOLS.i(3), 0.1);
  for (const v of whole(0, 8)) { const a = ((15 * (v - 4)) * Math.PI) / 180; near(M.ray(a, 0).x, 0); near(M.ray(a, 0).y, 1); near(Math.cos(M.ray(a, 0).angle - a), 1); for (const T of whole(0, 12)) { const t = T / 4, z = M.ray(a, t), h = 1e-5, p = M.ray(a, t + h), m = M.ray(a, t - h); near((p.x - m.x) / (2 * h), z.y * Math.cos(z.angle), 1e-6); near((p.y - m.y) / (2 * h), z.y * Math.sin(z.angle), 1e-6); near(Math.cos(z.angle) / z.y, Math.cos(a), 1e-6); if (a) near((z.x - Math.tan(a)) ** 2 + z.y ** 2, 1 / Math.cos(a) ** 2, 1e-6); } }
  for (const a of whole(-2, 2)) for (const b of whole(-2, 2)) { const Z = M.zeros(a, b); for (const z of Z) near(a * Math.cos((z * Math.PI) / 180) ** 2 + b * Math.sin((z * Math.PI) / 180) ** 2, 0); assert.equal(Z.length, !a && !b ? 0 : !a || !b ? 1 : a * b < 0 ? 2 : 0); }
  for (const i of whole(-8, 16)) { const d = i / 2; let turns = 0; for (const j of whole(0, 719)) { const s = (k) => { const t = ((j + 0.25 + k) * Math.PI) / 360, h = 1e-4, [x0, y0] = M.front(3, 2, t - h, d), [x1, y1] = M.front(3, 2, t + h, d); return Math.sign((x1 - x0) * -3 * Math.sin(t) + (y1 - y0) * 2 * Math.cos(t)); }; if (s(0) !== s(1)) turns += 1; } assert.equal(turns, M.cusps(3, 2, d) ? 4 : 0, `${d}`); } assert.equal(M.cusps(2, 2, 2), false); near(Math.hypot(...M.front(2, 2, 1, 2)), 0);
  assert.equal(M.among(180, 0, 0), true); assert.equal(M.among(90, 15, 60), false); assert.equal(M.among(90, 0, 90), true); assert.equal(M.among(0, 165, 15), true);
});

test('Cluster algebras: mutations, exact sequences, Laurent polynomials, flips of a hexagon', () => {
  const M = MUTATE, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), A3 = [[0, 1, 0], [-1, 0, 1], [0, -1, 0]];
  const all = new Map(), todo = [A3]; while (todo.length) { const B = todo.pop(); if (all.has(String(B))) continue; all.set(String(B), B); for (const k of [0, 1, 2]) { const C = M.mutate(B, k); assert.equal(String(M.mutate(C, k)), String(B)); C.forEach((r, i) => r.forEach((b, j) => assert.equal(b + C[j][i], 0))); todo.push(C); } } assert.equal(all.size, 14); assert.ok([...all.values()].every((B) => B.flat().every((b) => Math.abs(b) < 2)));
  const K = [[0, 2, -2], [-2, 0, 2], [2, -2, 0]]; assert.equal(String(M.mutate(K, 1)), String([[0, -2, 2], [2, 0, -2], [-2, 2, 0]]));
  assert.deepEqual(M.sequence(1, 7), [1n, 1n, 2n, 3n, 2n, 1n, 1n]); assert.deepEqual(M.sequence(2, 7), [1n, 1n, 2n, 5n, 13n, 34n, 89n]); for (const b of [1, 2, 3]) { const s = M.sequence(b, 8); for (const i of whole(1, 6)) assert.equal(s[i - 1] * s[i + 1], s[i] ** BigInt(b) + 1n); }
  for (const b of [1, 2]) for (const n of whole(1, 7)) { const V = M.variable(b, n), at = (x, y) => [...V].reduce((s, [e, c]) => { const [i, j] = e.split(',').map(Number); return s + c * x ** i * y ** j; }, 0); assert.ok([...V.values()].every((c) => Number.isInteger(c) && c > 0)); assert.equal(BigInt(at(1, 1)), M.sequence(b, n)[n - 1]); let [x, y] = [2, 3]; for (const _ of whole(2, n)) [x, y] = [y, (y ** b + 1) / x]; assert.ok(Math.abs(at(2, 3) - x) < 1e-6 * x, `${b} ${n}`); }
  assert.equal(M.DIAGONALS.length, 9); const seen = new Set(), next = [[[0, 2], [2, 5], [3, 5]]]; while (next.length) { const T = next.pop(), name = T.map(String).sort().join('|'); if (seen.has(name)) continue; seen.add(name); for (const k of [0, 1, 2]) { const S = M.flip(T, k); assert.ok(M.cross(S[k], T[k])); assert.ok(S.every((d, i) => S.every((e, j) => i === j || !M.cross(d, e)))); assert.equal(String(M.flip(S, k)), String(T)); next.push(S); } } assert.equal(seen.size, 14);
});

test('Optimal transport: plans and prices, distances, maps to an ellipse, steps of the entropy', () => {
  const M = CARRY, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  const plans = []; for (const a of whole(0, 2)) for (const b of whole(0, 2 - a)) { const c = 2 - a - b; if (c <= M.WANT[2]) plans.push([[3 - a, 3 - b, 1 - c], [a, b, c]]); } assert.equal(plans.length, 5); assert.equal(Math.min(...plans.map(M.cost)), 10); assert.equal(Math.min(...plans.filter((p) => p[0][2]).map(M.cost)), 11); assert.ok(plans.every((p) => M.WANT.some((_, j) => p[0][j] && p[1][j])));
  for (const p of plans) for (const [j, k] of [[0, 1], [0, 2], [1, 2]]) { const q = M.around(p, j, k); assert.deepEqual(q.map((r) => r.reduce((a, b) => a + b, 0)), M.HAVE); assert.deepEqual(M.WANT.map((_, c) => q[0][c] + q[1][c]), M.WANT); assert.equal(String(M.around(q, k, j)), String(p)); }
  for (const p of whole(-4, 1)) { M.prices(p).forEach((x, j) => assert.ok(x <= M.COST[0][j] && x + p <= M.COST[1][j])); assert.ok(M.earned(p) <= 10); } assert.equal(M.earned(-1), 10);
  for (const s of whole(-8, 8)) for (const w of whole(0, 6)) { const D = M.distances(s / 2, w / 2), at = [0, 1, 2].map((i) => s / 2 + (w / 2) * i), all = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]; near(D.one, Math.min(...all.map((o) => o.reduce((t, k, i) => t + Math.abs(at[k] - i), 0) / 3))); near(D.two ** 2, Math.min(...all.map((o) => o.reduce((t, k, i) => t + (at[k] - i) ** 2, 0) / 3))); assert.ok(D.two >= D.one - 1e-9 && D.total >= -1e-9 && D.total <= 1); }
  near(M.turned(2, 0), 1); near(M.turned(1, Math.PI / 2), 4); for (const a of [1, 2, 3]) for (const k of whole(1, 11)) assert.ok(M.turned(a, (k * Math.PI) / 6) > M.turned(a, 0) + 1e-9);
  for (const s of [0.5, 1, 2]) for (const tau of [0.25, 1, 2]) { const r = M.step(s, tau), J = (x) => (x - s) ** 2 / (2 * tau) - Math.log(x); assert.ok(r > s && J(r) < J(r * 1.01) && J(r) < J(r * 0.99)); } let s = 0.5; for (const _ of whole(1, 4000)) s = M.step(s, 0.0005); near(s, Math.sqrt(4.25), 1e-3); near(whole(-800, 800).reduce((t, i) => t + M.bell(i / 100, 1, 0.5) / 100, 0), 1, 1e-6);
});

test('Computational number theory: powers, tests for primes, squares, point counts, indices', () => {
  const M = RECKON, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const e of whole(0, 60)) assert.equal(BigInt(M.power(7, e, 1009)), 7n ** BigInt(e) % 1009n); assert.equal(M.power(2, 100, 101), 1); assert.equal(M.gcd(-84, 35), 7);
  for (const n of whole(5, 400).filter((x) => x % 2)) { const c = M.chain(n, 2); assert.equal(c[c.length - 1].e, n - 1); c.slice(1).forEach((x, i) => assert.equal(x.v, c[i].v ** 2 % n)); const good = whole(1, n - 1).filter((a) => M.passes(n, a)).length; if (M.prime(n)) assert.equal(good, n - 1); else if (n > 9) assert.ok(good <= (n - 1) / 4, `${n}`); }
  assert.ok(M.passes(2047, 2) && !M.passes(2047, 3) && !M.prime(2047)); for (const n of [341, 561, 1729]) assert.ok(M.power(2, n - 1, n) === 1 && !M.passes(n, 2)); for (const n of [91, 341, 561, 703, 1729, 2047]) assert.ok(!M.passes(n, 5));
  for (const [x, e] of M.RELATIONS) assert.equal(x * x - M.N, e.reduce((p, k, i) => p * M.SMALL_PRIMES[i] ** k, 1)); let hits = 0; for (const m of whole(1, 63)) { const on = whole(0, 5).map((i) => !!((m >> i) & 1)); if (M.total(on).some((e) => e % 2)) continue; const { X, Y, g } = M.squares(on); assert.equal((X * X) % M.N, (Y * Y) % M.N); assert.equal(M.N % g, 0); assert.ok(on.filter((t) => t).length > 1); if (g > 1 && g < M.N) hits += 1; } assert.equal(hits, 4);
  for (const [a, b] of M.CURVES97) { let n = 1; for (const x of whole(0, 96)) for (const y of whole(0, 96)) if ((y * y - x * x * x - a * x - b) % 97 === 0) n += 1; assert.equal(98 - M.trace(a, b), n); } assert.deepEqual(M.CURVES97.map(([a, b]) => M.trace(a, b)), [18, 1]);
  assert.equal(M.index([[2, 0], [1, 2]]), 4); assert.equal(M.index([[2, 0], [0, 4]]), 8); assert.equal(M.index([[2, 0], [1, 2], [0, 4], [1, -2]]), 4); assert.equal(M.index([[2, 0], [4, 0]]), 0);
});

test('Shimura varieties: quarter turns, level structures, short bases, class numbers, traces', () => {
  const M = DATUM, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} ${y}`);
  for (const p of [-1, -0.5, 0, 1]) for (const r of [-2, 0.5, 1.5]) { const [a, b] = M.quarter(p, r); near(a[0] * a[0] + b[0] * a[1], -1); near(a[1] * a[0] + b[1] * a[1], 0); near(a[0] * b[0] + b[0] * b[1], 0); near(a[1] * b[0] + b[1] * b[1], -1); const t = { x: -p / r, y: 1 / r }; near(t.x + t.y * a[0], 0); near(t.y * a[1], 1); }
  const points = whole(1, 24).map((i) => [Math.floor(i / 5), i % 5]); assert.deepEqual(['c', 'g', 'p'].map((k) => points.filter(([a, b]) => M.same(k, a, b)).length), [24, 8, 4]); assert.ok(M.same('g', 2, 0) && !M.same('p', 2, 0) && M.same('p', 0, 1));
  for (const b of whole(-4, 4).map((x) => x / 2)) for (const c of whole(1, 8).map((x) => x / 2)) { if (c <= b * b) continue; const { u, v, dot, uu, vv } = M.shortest(b, c); near(Math.abs(u[0] * v[1] - u[1] * v[0]), Math.sqrt(c - b * b)); assert.ok(uu <= vv + 1e-9 && 2 * Math.abs(dot) <= uu + 1e-9); for (const x of whole(-6, 6)) for (const y of whole(-6, 6)) if (x || y) assert.ok(x * x + 2 * b * x * y + c * y * y > uu - 1e-9); if (b % 1 === 0) assert.equal(dot, 0); }
  const curve = ([a1, a2, a3, a4, a6], p) => p - whole(0, p - 1).flatMap((x) => whole(0, p - 1).filter((y) => (y * y + a1 * x * y + a3 * y - x ** 3 - a2 * x * x - a4 * x - a6) % p === 0)).length; for (const p of [3, 17]) assert.deepEqual([curve([1, 0, 1, -5, -8], p), curve([1, -1, 1, -3, 3], p)], [M.EIGEN[p][0], M.EIGEN[p][2]]);
  for (const p of [5, 7, 11, 13]) { near(M.traces(p).reduce((s, t) => s + M.hurwitz(4 * p - t * t), 0), 2 * p); const w = {}; for (const a of whole(0, p - 1)) for (const b of whole(0, p - 1)) { if ((4 * a ** 3 + 27 * b * b) % p === 0) continue; const t = curve([0, 0, 0, a, b], p); w[t] = (w[t] || 0) + 1 / (p - 1); } for (const t of M.traces(p)) near(w[t], M.hurwitz(4 * p - t * t) / 2); }
  let c = [1, ...Array(13).fill(0)]; for (const n of whole(1, 13)) for (let i = 0; i < 24; i += 1) c = c.map((x, j) => x - (j >= n ? c[j - n] : 0)); for (const p of [5, 7, 11, 13]) { assert.equal(M.heckeTrace(12, p), c[p - 1]); assert.equal(M.heckeTrace(4, p), 0); assert.equal(M.heckeTrace(10, p), 0); const e4 = (n) => (n ? 240 * whole(1, n).filter((d) => n % d === 0).reduce((s, d) => s + d ** 3, 0) : 1); assert.equal(M.heckeTrace(16, p), whole(0, p - 1).reduce((s, n) => s + c[p - 1 - n] * e4(n), 0)); }
});

test('D-modules: products of operators, sizes of modules, circuits, loops, roots', () => {
  const M = WEYL, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} ${y}`), d = (f) => f.slice(1).map((c, i) => (i + 1) * c), x = (f) => [0, ...f], trim = (f) => { const g = [...f]; while (g.length && g[g.length - 1] === 0) g.pop(); return g; };
  for (const m of whole(0, 255)) { const word = whole(0, 7).map((i) => (m >> i) & 1); if (word.filter((t) => t).length > 4 || word.filter((t) => !t).length > 4) continue; let c = M.ONE(); for (const t of word) c = t ? M.timesX(c) : M.timesD(c); for (const n of [0, 2, 3, 5]) { let f = [...Array(n).fill(0), 1]; for (const t of word) f = t ? x(f) : d(f); assert.deepEqual(trim(M.apply(c, n)), trim(f)); } const f = M.apply(c, 3)[3]; if (f) assert.ok(f >= 3); }
  for (const k of whole(1, 6)) assert.deepEqual(['0', 'd', 'x', 'e', 'a', 'b'].map((m) => M.standard(M.MODULES[m], k).length), [((k + 1) * (k + 2)) / 2, k + 1, k + 1, 2 * k + 1, 2 * k + 1, 0]);
  for (const p of whole(0, 4)) for (const q of whole(0, 4)) for (const n of whole(1, 4)) { const a = M.walk(p, q, 0), b = M.walk(p, q, 4 * n), same = Math.hypot(a.u[0] - b.u[0], a.u[1] - b.u[1], a.v[0] - b.v[0], a.v[1] - b.v[1]) < 1e-9; assert.equal(M.back(p, q, n), same); }
  const mean = (a, b) => { let [s, t] = [a, b]; for (let i = 0; i < 40; i += 1) [s, t] = [(s + t) / 2, Math.sqrt(s * t)]; return s; }, K = (t) => Math.PI / 2 / mean(1, Math.sqrt(1 - t)); near(K(0.3) * 0.3 * 0, 0); { const t = 1e-6; assert.ok(Math.abs(K(1 - t) + (Math.log(t / 16) / Math.PI) * K(t)) < 1e-5); const h = 1e-3, u = [K(0.3 - h), K(0.3), K(0.3 + h)], d1 = (u[2] - u[0]) / (2 * h), d2 = (u[2] - 2 * u[1] + u[0]) / (h * h); assert.ok(Math.abs(0.21 * d2 + 0.4 * d1 - u[1] / 4) < 1e-4); }
  const L = M.LOOPS; for (const z of [[1, 0], [-3, 4], [5, -2]]) { assert.deepEqual(L.A(L.a(z)), z); assert.deepEqual(L.B(L.b(z)), z); for (const k of 'aAbB') { const w = L[k](z); assert.ok((((w[0] - 1) % 4) + 4) % 4 === 0 && w[1] % 2 === 0); } } assert.deepEqual(L.A(L.b([1, 0])), [5, -2]); assert.deepEqual(L.A(L.B(L.B([1, 0]))), [-7, 4]);
  for (const k of [1, 2, 3]) assert.deepEqual(M.ROOTS[k], whole(1, k).map((j) => (-12 * j) / k).sort((a, b) => a - b)); for (const r of Object.values(M.ROOTS)) assert.ok(r.includes(-12) && r.every((s) => s < 0));
});

test('Iwasawa theory: places in a tree, polygons, orders of groups, Bernoulli numbers, ranks', () => {
  const M = TOWER, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), val = (x, p) => { let n = 0; for (let y = x < 0n ? -x : x; y % BigInt(p) === 0n; y /= BigInt(p)) n += 1; return n; };
  for (const n of [1, 2, 3]) assert.deepEqual(whole(0, 3 ** n - 1).map((x) => M.place(x, n)).sort((a, b) => a - b), whole(0, 3 ** n - 1)); for (const x of whole(0, 26)) assert.equal(Math.floor(M.place(x, 3) / 3), M.place(x % 9, 2));
  for (const m of whole(0, 255)) { const v = whole(0, 3).map((i) => (m >> (2 * i)) & 3), { mu, lambda, pieces } = M.polygon(v); assert.equal(mu, Math.min(...v)); assert.ok(v.every((y, i) => i >= lambda || y > mu) && v[lambda] === mu); assert.equal(pieces.reduce((s, [i, j]) => s + j - i, 0), lambda); const slope = ([i, j]) => (v[i] - v[j]) / (j - i); pieces.forEach((s, i) => { assert.ok(slope(s) > 0); if (i) assert.ok(slope(pieces[i - 1]) > slope(s)); for (const k of whole(0, lambda)) assert.ok(v[k] >= v[s[0]] - slope(s) * (k - s[0]) - 1e-9); }); }
  for (const n of whole(0, 3)) { const q = 3 ** n, power = (a, d) => { let x = [1n, 0n]; for (let i = 0; i < q; i += 1) x = [x[0] * a[0] + d * x[1] * a[1], x[0] * a[1] + x[1] * a[0]]; return [x[0] - 1n, x[1]]; }; assert.equal(M.exponent(0, 'a', n), val(4n ** BigInt(q) - 1n, 3)); assert.equal(M.exponent(0, 'b', n), val(10n ** BigInt(q) - 1n, 3)); const [a, b] = power([1n, 1n], 3n); assert.equal(M.exponent(0, 'c', n), val(a * a - 3n * b * b, 3)); assert.equal(M.exponent(1, 'c', n), q + 2 * n + 1); assert.equal(val((-2n) ** BigInt(q) - 1n, 3), n + 1); }
  assert.deepEqual([2, 4, 10, 12].map((k) => M.bernoulli(k)), [[1n, 6n], [-1n, 30n], [5n, 66n], [-691n, 2730n]]); for (const k of whole(1, 25).map((i) => 2 * i)) { const d = M.digits(k); assert.equal(d === null, k % 6 === 0); if (!d) continue; const [a, b] = M.bernoulli(k), v = BigInt(d[0] + 7 * d[1] + 49 * d[2]); assert.equal((v * b * BigInt(k) + a * (1n - 7n ** BigInt(k - 1))) % (343n * (k % 7 ? 1n : 7n)) % 343n, 0n); for (const l of whole(1, 25).map((i) => 2 * i)) { const e = M.digits(l); if (e && (k - l) % 6 === 0) assert.ok(M.common(d, e) >= ((k - l) % 42 === 0 ? 2 : 1)); } }
  assert.deepEqual(M.PRIMES.map((p) => whole(1, (p - 3) / 2).map((i) => 2 * i).filter((k) => M.divides(p, k))), [[], [], [], [], [32], [44], [58], [68], [24], [22], [130], [62, 110]]);
  assert.deepEqual(whole(0, 3).map((n) => M.rank([true, true, true, false], n)), [1, 3, 3, 3]);
});

test('Counting curves: staircases, signed zeros, piles, covers, two series, hooks, bound states', () => {
  const M = ENUMERATE, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  const stairs = []; const grow = (h) => { if (h.length === 5) stairs.push(h); else for (const k of whole(0, h.at(-1) ?? 4)) grow([...h, k]); }; grow([]);
  for (const h of stairs) { const inside = (i, j) => (h[i] ?? 0) <= j, G = M.generators(h); for (const i of whole(0, 6)) for (const j of whole(0, 6)) assert.equal(inside(i, j), G.some(([a, b]) => a <= i && b <= j)); for (const [a, b] of G) assert.ok(inside(a, b) && (a === 0 || !inside(a - 1, b)) && (b === 0 || !inside(a, b - 1)));
    const n = h.reduce((s, x) => s + x, 0), H = M.hooks(h); assert.equal(H.length, n); if (n > 0 && n < 9) { let ways = 0; const walk = (s, left) => { if (!left) { ways += 1; return; } s.forEach((c, i) => { if (c > (s[i + 1] ?? 0)) walk(s.map((x, k) => x - (k === i ? 1 : 0)), left - 1); }); }; walk(h, n); assert.equal(ways, whole(1, n).reduce((s, k) => s * k, 1) / H.reduce((s, k) => s * k, 1)); } }
  for (const a of whole(-3, 3)) for (const c of whole(-4, 4)) { const Z = M.zeros(a, c); for (const { x, s } of Z) { near(x ** 3 - a * x + c, 0, 1e-9); if (a || c) assert.equal(Math.sign(Math.round(1e6 * (3 * x * x - a))), s); } assert.equal(Z.reduce((t, z) => t + z.s, 0), 1); }
  const seen = new Set(['000000000000000000000000000']); let layer = [Array(27).fill(0)]; const count = [1]; for (const n of whole(1, 3)) { const next = new Map(); for (const b of layer) for (const k of whole(0, 26)) { const [x, y, z] = [k % 3, Math.floor(k / 3) % 3, Math.floor(k / 9)]; if (b[k] || (x && !b[k - 1]) || (y && !b[k - 3]) || (z && !b[k - 9])) continue; const c = b.slice(); c[k] = 1; next.set(c.join(''), c); } layer = [...next.values()]; count.push(layer.length); seen.add(n); } assert.deepEqual(count, whole(0, 3).map(M.piles)); assert.deepEqual(whole(4, 8).map(M.piles), [13, 24, 48, 86, 160]);
  assert.equal(M.loose([[2, 1, 0], [1, 0, 0], [0, 0, 0]]), 3); assert.equal(M.loose([[1, 1, 0], [1, 1, 0], [0, 0, 0]]), 1);
  assert.equal(M.covers64(2875, 609250, 2) / 64, 609250 + 2875 / 8); assert.equal(M.covers64(4, 1, 4), 12); near(M.covers64(27, 5, 3) / 64, 1);
  for (const v of [0.5, 1, 2, 3]) near(M.sheaves(v, 200), M.exact(v), 1e-9); near(M.maps(0.5, 4), M.exact(0.5), 1e-6); for (const m of whole(1, 8)) assert.ok(M.sheaves(1, m) < M.exact(1));
  for (const m of [0, 1, 2]) { assert.equal(M.stable(m, false).length, 2); for (const [a, b] of M.stable(m, true)) assert.ok(a * a + b * b - m * a * b <= 1); } assert.equal(M.stable(1, true).length, 3);
});

test('Tropical geometry: bends, balanced conics, exponents, stable intersection, coins, corners', () => {
  const M = TROPIC, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  for (const a of whole(-4, 4)) for (const b of whole(-4, 4)) for (const c of whole(-4, 4)) { const Z = M.bends(a, b, c); assert.equal(Z.reduce((s, z) => s + z.m, 0), 2); for (const x of whole(-20, 20).map((i) => i / 2)) near(Math.min(a, b + x, c + 2 * x), c + Z.reduce((s, z) => s + z.m * Math.min(x, z.x), 0)); }
  const R = 50; for (const p of whole(0, 5)) for (const q of whole(0, 5)) for (const r of whole(0, 5)) { const T = M.conic(p, q, r), E = M.edges(T, R), C = M.corners2(E, R), f = (t, [x, y]) => t.a + t.i * x + t.j * y; assert.ok(C.length >= 1 && C.length <= 4); let area = 0;
    for (const e of E) { const mid = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2], least = Math.min(...T.map((t) => f(t, mid))); near(f(e.s, mid), least); near(f(e.t, mid), least); }
    for (const c of C) { assert.ok(Math.max(...c.map(Math.abs)) < 6.3); const sum = [0, 0]; for (const e of E) for (const [z, o] of [[e.p, e.q], [e.q, e.p]]) if (Math.hypot(z[0] - c[0], z[1] - c[1]) < 1e-6) { const n = Math.hypot(o[0] - z[0], o[1] - z[1]), l = Math.hypot(e.s.i - e.t.i, e.s.j - e.t.j); sum[0] += (l * (o[0] - z[0])) / n; sum[1] += (l * (o[1] - z[1])) / n; } near(sum[0], 0); near(sum[1], 0); const on = T.filter((t) => Math.abs(f(t, c) - Math.min(...T.map((s) => f(s, c)))) < 1e-9); const g = [0, 1].map((k) => on.reduce((s, t) => s + [t.i, t.j][k], 0) / on.length), P = on.map((t) => [t.i - g[0], t.j - g[1]]).sort((u, v) => Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0])); const hull = P.filter((u, i) => { const v = P[(i + P.length - 1) % P.length], w = P[(i + 1) % P.length]; return Math.abs((u[0] - v[0]) * (w[1] - u[1]) - (u[1] - v[1]) * (w[0] - u[0])) > 1e-9; }); area += Math.abs(hull.reduce((s, u, i) => { const v = hull[(i + 1) % hull.length]; return s + u[0] * v[1] - u[1] * v[0]; }, 0)) / 2; } near(area, 2); }
  for (const a of whole(-16, 16)) for (const b of whole(1, 16)) if (a !== 0 && a !== b) { const v = [M.val2(a, b), M.val2(b - a, b), 0].sort((x, y) => x - y); assert.equal(v[0], v[1]); }
  for (const s of whole(-4, 4)) for (const t of whole(-4, 4)) assert.equal(M.meet(s, t).reduce((n, z) => n + z.m, 0), 2); assert.deepEqual(M.meet(2, 2), [{ x: 2, y: 2, m: 2 }]);
  const mod = (d) => (((d[1] + 2 * d[2] + 5 * d[3]) % 8) + 8) % 8; for (const d of Object.values(M.STARTS)) for (const v of whole(0, 3)) { const e = M.pay(d, v); assert.equal(e.reduce((s, x) => s + x, 0), d.reduce((s, x) => s + x, 0)); assert.equal(mod(e), mod(d)); assert.ok(e.some((x) => x < 0)); } assert.equal(mod(M.STARTS['3']), 7); assert.deepEqual([1, 2, 3].reduce(M.pay, M.STARTS['1']).every((x) => x >= 0), true);
  for (const a of whole(-2, 2)) for (const b of whole(-2, 2)) for (const c of whole(-2, 2)) for (const d of whole(-2, 2)) { const u = [a, b], v = [c, d], w = [-a - c, -b - d], m = M.multiplicity(u, v); assert.equal(m, M.multiplicity(v, w)); for (const z of [u, v, w]) if (M.weight(z) > 1) assert.equal(m % M.weight(z), 0); }
});

test('Numerical analysis: digits, tangents, rules for areas, the heat scheme, energies', () => {
  const M = ACCURACY, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  for (const k of whole(1, 8)) for (const d of whole(4, 10)) { const w = M.twoWays(10 ** k, d); near(w.sum / w.exact, 1, 2 * 10 ** (1 - d)); near(w.exact, (Math.sqrt(10 ** k + 1) - Math.sqrt(10 ** k)), 1e-11); } assert.equal(M.twoWays(1e8, 8).minus, 0); assert.ok(M.good(M.twoWays(1e4, 10).minus, M.twoWays(1e4, 10).exact, 10) >= 5); assert.equal(M.good(1.23, 1.234, 8), 2);
  near(M.cubic(M.ZERO), 0, 1e-12); assert.deepEqual(M.newton(0, 4), [0, 1, 0, 1, 0]); for (const a of whole(-30, -20)) { const X = M.newton(a / 10, 8); X.forEach((x, i) => { if (i && Math.abs(X[i - 1] - M.ZERO) > 1e-9) assert.ok(x > X[i - 1] && x < M.ZERO + 1e-12); }); } for (const a of whole(-30, 20)) for (const x of M.newton(a / 10, 8)) assert.ok(Number.isFinite(x)); for (const x of [-2, 0.3, 1.5]) near((M.cubic(x + 1e-5) - M.cubic(x - 1e-5)) / 2e-5, M.slope(x), 1e-6);
  const { f: cube } = M.INTEGRANDS['3'], { f: four } = M.INTEGRANDS['4']; for (const n of whole(1, 16)) { near(M.rule(cube, n, true), 1 / 4, 1e-14); near(M.rule(four, n, true) - 1 / 5, 24 / (2880 * n ** 4), 1e-14); assert.ok(M.rule(four, n, false) > 1 / 5); near(M.rule((x) => x * x, n, false) - 1 / 3, 1 / (6 * n * n), 1e-13); } const root = M.INTEGRANDS.r; near(M.rule(root.f, 4000, true), root.exact, 1e-5);
  for (const l of whole(1, 14).map((x) => x / 20)) for (const n of whole(0, 30)) { const u = M.heat(l, n); for (const i of whole(0, 6)) near(u[i] / (1 + Math.abs(u[i])), u[14 - i] / (1 + Math.abs(u[i])), 1e-6); if (l <= 0.5) assert.ok(Math.min(...u) >= -1e-15 && Math.max(...u) <= 1); } near(M.heat(0.6, 1)[7], -0.2); assert.ok(Math.max(...M.heat(0.7, 30)) > 1000); assert.ok(Math.max(...M.heat(0.25, 10)) < 0.2);
  let best = Infinity; for (const a of whole(0, 6)) for (const b of whole(0, 6)) for (const c of whole(0, 6)) { const e = M.energy([a / 4, b / 4, c / 4]); best = Math.min(best, e); if (e < -2.49) assert.deepEqual([a, b, c], [3, 4, 3]); } near(best, -2.5); near(M.energy([0.75, 0.75, 0.75]), -2.25);
});

test('Geometric measure theory: variation, stairs, densities, shadows, lines of equal height, boundaries, nets', () => {
  const M = GMT, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  for (const a of whole(0, 4)) for (const b of whole(0, 4)) for (const c of whole(0, 4)) { const v = M.variation([a, b, c]), h = [a, b, c]; assert.equal(v, whole(0, 3).reduce((s, t) => s + [0, ...h, 0].slice(1).filter((x, i) => x > t !== [0, ...h, 0][i] > t).length, 0)); assert.ok(v >= 2 * Math.max(...h)); }
  for (const n of whole(1, 12)) for (const c of whole(0, 8).map((k) => k / 8)) { const p = M.stairs(n, c); near(M.long(p), 2 - c * (2 - Math.SQRT2)); const area = p.slice(1).reduce((s, z, i) => s + ((z[0] - p[i][0]) * (z[1] + p[i][1])) / 2, 0); near(area - 0.5, (1 - c * c) / (2 * n)); }
  for (const r of [1, 0.5, 0.25, 0.125, 0.0625]) { assert.ok(M.density('c', r) > 1); let t = 0; const N = 20000; for (let i = 0; i < N; i += 1) { const a = (2 * Math.PI * i) / N; if (Math.hypot(1.2 * Math.cos(a) - 1.2, 1.2 * Math.sin(a)) < r) t += (2.4 * Math.PI) / N; } near(t / (2 * r), M.density('c', r), 0.01); } assert.deepEqual(['k', 'e', 'y', 'x'].map((p) => M.density(p, 0.5)), [1, 0.5, 1.5, 2]);
  for (const n of whole(1, 4)) { near(M.union(M.shadow(n, 0)), 2 ** -n); near(M.union(M.shadow(n, 0.5)), 1.5 / Math.hypot(1, 0.5)); for (const k of whole(0, 8)) { const s = k / 8; if (n > 1) assert.ok(M.union(M.shadow(n, s)) <= M.union(M.shadow(n - 1, s)) + 1e-9); assert.ok(M.union(M.shadow(n, s)) < 1.35); if (k !== 4) assert.ok(M.union(M.shadow(n, s)) < (1 + s) / Math.hypot(1, s) - 1e-6); } }
  for (const h of Object.values(M.HILLS)) { near(h.at(h.top).area, 4); for (const k of whole(1, 18)) { const t = (h.top * k) / 20 + 0.001, e = 1e-5; near(((h.at(t + e).area - h.at(t - e).area) / (2 * e)) * h.steep, h.at(t).line, 1e-3); } }
  for (const a of whole(-2, 2)) for (const b of whole(-2, 2)) for (const c of whole(-2, 2)) { const x = M.flow(a, b, c); assert.equal(x.ends.reduce((s, n) => s + n, 0), 0); assert.ok(x.mass >= 5 * Math.max(0, x.ends[2]) - 2 * Math.abs(x.ends[1]) * 5); } assert.deepEqual(M.flow(1, 1, 0), { ends: [-1, 0, 1], mass: 7 });
  for (const h of whole(3, 10).map((k) => k / 10)) { const best = Math.min(...whole(0, 1000).map((k) => M.net(k / 1000, h))); near(best, 2 + 2 * Math.sqrt(3) * h, 1e-4); }
});

test('Ricci flow: spheres, marks that spread like heat, the cigar, cut necks, squashed spheres', () => {
  const M = RICCI, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  for (const r of [1, 1.5, 2, 3]) { assert.equal(M.ball(r, r * r / 4), 0); assert.ok(M.ball(r, r * r / 4 - 0.01) > 0); near(M.ball(r, 0.1) ** 2, r * r - 0.4); near(M.ball(r, 0.1, 2) ** 2, r * r - 0.2); }
  for (const a of [0, 0.5, 0.9]) for (const t of [0, 1, 3]) { const s = M.marks(a, t); s.forEach((x, i) => near(x + a * Math.exp(-t) * Math.sin(x), (Math.PI * i) / 6)); assert.ok(M.uneven(s) >= 1 - 1e-9); if (t) assert.ok(M.uneven(s) <= M.uneven(M.marks(a, t - 1)) + 1e-9); } assert.ok(M.uneven(M.marks(0.9, 2)) > 1.2 && M.uneven(M.marks(0.9, 2.25)) < 1.2);
  for (const x of whole(1, 8)) for (const t of [0, 0.3, 1]) { const c = M.cigar(x, t), E = Math.exp(4 * t); near(c.round, (2 * Math.PI * x) / Math.sqrt(E + x * x)); near(c.K, (2 * E) / (E + x * x)); let d = 0; for (const i of whole(0, 1999)) d += (x / 2000) / Math.sqrt(E + ((i + 0.5) * x / 2000) ** 2); near(c.s, d, 1e-5); }
  const E = [[0, 1], [1, 2], [0, 2], [2, 3]]; for (const k of whole(0, 15)) { const x = M.pieces(E.filter((_, i) => (k >> i) & 1)); assert.equal(x.loops, (k & 7) === 7 ? 1 : 0); assert.ok(!(x.n === 3 && x.loops)); }
  for (const a of whole(1, 4)) for (const b of whole(1, 4)) for (const c of whole(1, 4)) { const run = M.squash([a, b, c]), q = (v) => Math.max(...v) / Math.min(...v); near(q(run.at(-1).v), 1, 0.03); for (let i = 1; i < run.length; i += 1) assert.ok(q(run[i].v) <= q(run[i - 1].v) + 1e-9); if (a === b && b === c) near(run.at(-1).t, (a * a) / 4, 1e-3); }
  const r = M.rate([1, 4, 16]), [A, B, C] = [1, 4, 16]; near(r[2] / C - r[0] / A, (-8 * (C - A) * (A + C - B)) / (A * B * C));
});

test('Infinity-topoi: gluing, shifts, quotients, adjoint families, hypercovers, strands, Frobenius', () => {
  const M = GLUE, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), E = [[0, 1], [1, 2], [0, 2], [0, 1]];
  for (const k of whole(0, 15)) { const on = E.filter((_, i) => (k >> i) & 1), x = M.glued(3, on), near = new Set([0]); for (const _ of on) for (const [a, b] of on) { if (near.has(a)) near.add(b); if (near.has(b)) near.add(a); } assert.equal(x.pieces === 1, near.size === 3); assert.equal(x.pieces - x.loops, 3 - on.length); assert.ok(on.length < 4 || x.loops > 0); }
  for (const a of whole(0, 2)) for (const b of whole(0, 2)) for (const c of whole(0, 2)) { const x = M.charts(a, b, c); assert.equal(x.good, x.twist === 0 ? 3 : 0); assert.equal(M.charts((a + 1) % 3, (b + 2) % 3, c).twist, x.twist); }
  for (const size of [6, 3, 1]) for (const m of [1, 2, 3, 6]) { const x = M.quotient(size, m); assert.equal(x.orbits * m, size * x.stab); let pairs = 0; for (const i of whole(0, size - 1)) for (const j of whole(0, size - 1)) if (whole(0, m - 1).some((k) => (i + (k * 6) / m) % size === j)) pairs += 1; assert.equal(x.seen, pairs); assert.equal(x.seen === x.arrows, x.stab === 1); }
  const maps = (e, f) => e.reduce((s, n, i) => s * f[i] ** n, 1); for (const p of whole(0, 3)) for (const q of whole(0, 3)) for (const a of whole(1, 3)) for (const b of whole(1, 3)) { const x = M.adjoint(p, q, a, b, 2); assert.equal(x.up, maps([p, p, q], [a, b, 2])); assert.equal(x.down, maps([p, q], [a * b, 2])); assert.equal(x.up, x.down); }
  for (const m of whole(2, 6)) for (const t of whole(0, m)) { const x = M.caps(m, t); assert.equal(1 - x.loops + x.hollows, x.chi); assert.ok(!(x.loops && x.hollows)); }
  for (const n of [5, 7, 8]) for (const p of M.PRIMES) if (p !== n) { const f = M.frobenius(n, p), c = M.cycles(f); assert.equal(c.flat().length, n); assert.equal(f.filter((x, i) => x === i).length, M.fixed(n, p)); if (n === 8) assert.ok(c.every((q) => q.length <= 2)); }
});

test('Quaternions and octonions: doubling, zero divisors, the plane of Fano, sums of squares', () => {
  const M = DIVISION, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), same = (x, y) => x.every((t, i) => Math.abs(t - y[i]) < 1e-9), [o, i, j, k] = whole(0, 3).map((n) => M.unit(4, n));
  assert.ok(same(M.times(i, j), k) && same(M.times(j, k), i) && same(M.times(k, i), j) && same(M.times(j, i), M.bar(k)) && same(M.times(i, i), o.map((t) => -t)));
  const some = (n, s) => whole(1, n).map((t) => ((t * t * 7 + s * 13 * t + 5) % 11) - 5);
  for (const n of [1, 2, 4, 8]) for (const s of whole(1, 6)) { const x = some(n, s), y = some(n, s + 3); assert.equal(M.size2(M.times(x, y)), M.size2(x) * M.size2(y)); assert.ok(same(M.times(x, M.times(x, y)), M.times(M.times(x, x), y))); if (n < 8) assert.ok(same(M.times(M.times(x, y), some(n, s + 5)), M.times(x, M.times(y, some(n, s + 5))))); }
  const sizes = new Set(); for (const c of whole(1, 15)) for (const d of whole(1, 15)) for (const s of [1, -1]) if (c !== d) { sizes.add(M.size2(M.pair(16, 10, c, d, s))); if (c < 8 && d < 8) assert.equal(M.size2(M.pair(8, 2, c, d, s)), 4); } assert.deepEqual([...sizes].sort(), [0, 4, 8]); assert.equal(M.size2(M.pair(16, 10, 4, 15, -1)), 0);
  for (const a of whole(1, 7)) for (const b of whole(1, 7)) for (const c of whole(1, 7)) { const [x, y, z] = [a, b, c].map((t) => [1, t]), L = M.fano(M.fano(x, y), z), R = M.fano(x, M.fano(y, z)), line = M.LINES.some((l) => [a, b, c].every((t) => l.includes(t))); assert.equal(L[1], R[1]); assert.equal(L[0] === R[0], line || new Set([a, b, c]).size < 3); }
  for (const t of whole(1, 7)) assert.deepEqual(M.fano([1, t], [1, (t % 7) + 1]), [1, ((t + 2) % 7) + 1]);
  for (const n of whole(1, 225)) { let m = n; while (m % 4 === 0) m /= 4; assert.equal(!!M.squares(n, 3), m % 8 !== 7); assert.ok(M.squares(n, 4)); } for (const m of whole(1, 15)) for (const n of whole(1, 15)) if (M.squares(m, 2) && M.squares(n, 2)) assert.ok(M.squares(m * n, 2));
});

test('Mostow rigidity: lengths on a torus, dodecahedra, walks, images at infinity, whole points, volumes', () => {
  const M = RIGID, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} and ${b}`), whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), rad = Math.PI / 180;
  for (const l of whole(5, 30)) for (const t of whole(-30, 30)) { const q = M.torus(l / 10, t / 10), [x, y, z] = q.map((a) => 2 * Math.cosh(a / 2)); near((x * x + y * y + z * z) / (x * y * z), 1); assert.ok(Math.sinh(q[0] / 2) * Math.sinh(q[1] / 2) >= 1 - 1e-9); }
  for (const x of M.torus(2 * Math.acosh(1.5), -Math.acosh(1.5))) near(2 * Math.cosh(x / 2), 3);
  near(M.FLAT, 116.56505, 1e-4); near(M.inner(M.FLAT), 0, 1e-6); for (const w of whole(61, 116)) assert.ok(M.inner(w) < M.inner(w - 1));
  const dist = ([a, b], [c, d]) => Math.acosh(1 + (2 * ((a - c) ** 2 + (b - d) ** 2)) / ((1 - a * a - b * b) * (1 - c * c - d * d)));
  for (const s of [0.4, 1, 1.8]) for (const w of [30, 90, 150]) { const W = M.walk(s, w, 8); for (const k of whole(1, 8)) near(dist(W[k - 1], W[k]), s, 1e-5); for (const k of whole(2, 8)) near(dist(W[k - 2], W[k]), dist(W[0], W[2]), 1e-5); const far = M.walk(s, w, 200).map((z) => Math.hypot(...z)); if (M.reach(s, w) > 1.01) assert.ok(far[200] > 0.9999); if (M.reach(s, w) < 0.99) assert.ok(Math.max(...far.slice(150)) < 0.9999); }
  for (const n of whole(0, 5)) assert.equal(M.orbit(40, n).length, n ? 1 + 2 * (3 ** n - 1) : 1); for (const k of whole(0, 23)) { assert.equal(M.arcs(M.orbit(15 * k, 5)), 8); assert.equal(M.arcs(M.orbit(15 * k, 6)), 8); }
  for (const d of whole(2, 10)) assert.equal(whole(1, 12).some((y) => M.pell(d, y) !== null), d !== 4 && d !== 9); assert.equal(M.pell(2, 12), 17);
  const num = (w) => { let s = 0; const n = 20000; for (const k of whole(0, n - 1)) s -= Math.log(2 * Math.sin(((k + 0.5) * w * rad) / n)) / n; return s * w * rad; }; for (const w of [20, 60, 100]) near(M.lob(w), num(w), 1e-4);
  near(M.volume(60, 60), 1.0149416, 1e-5); for (const a of whole(1, 16)) for (const b of whole(1, 16)) assert.ok(M.volume(10 * a, 10 * b) < 1.015);
});

test('Model categories: lifts, paths upstairs, kernels and cokernels, arcs, walks with inverses', () => {
  const M = FILLER, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), gcd = (a, b) => (b ? gcd(b, a % b) : a), F = M.FIBRES;
  for (const i of [0, 1]) for (const u of [0, 1]) for (const v of [0, 1, 2]) { const I = [0, i], U = [0, u], V = [0, 0, v]; let n = 0; for (const a of whole(0, 3)) for (const b of whole(0, 3)) for (const c of whole(0, 3)) { const h = [a, b, c]; if (h.every((x, k) => F[x] === V[k]) && I.every((k, j) => h[k] === U[j])) n += 1; } assert.equal(M.fillers(I, U, V, F).reduce((s, x) => s * x.length, 1), n); if (i && v < 2) assert.ok(n > 0); }
  for (const c of whole(2, 10)) for (const e of whole(1, 10)) { assert.equal(M.follow('bar', c, e), e <= c); if (c >= 4) assert.ok(M.follow('ramp', c, e)); }
  for (const n of whole(1, 12)) for (const m of whole(2, 15)) { const { kernel, image } = M.times(n, m); assert.equal(kernel.length, gcd(n, m)); assert.equal(image.length * kernel.length, m); }
  for (const a of whole(1, 3)) for (const b of whole(1, 3)) for (const k of whole(1, 6)) { const { pieces, loops } = M.arcs(a, b, k); assert.equal(pieces - loops, a + b - k); assert.ok(loops >= 0); if (k <= b) assert.equal(loops, 0); }
  assert.deepEqual(M.word('fGfG'), { at: 'x', half: 4 }); assert.deepEqual(M.word('fFgG'), { at: 'x', half: 0 }); assert.deepEqual(M.word('gFg'), { at: 'y', half: -3 });
});

test('Mathematical chaos: growth of errors, period doubling, folds, visits, the kicked rotor, forced periods', () => {
  const M = CHAOS, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  const good = whole(1, 9).map((k) => M.fails(M.errors(k, 5).start)); assert.ok(good[8] - good[0] > 12); near((good[8] - good[0]) / 8, Math.log(10) / 0.906, 0.6);
  const top = { q: (a, x) => a * x * (1 - x), s: (a, x) => a * Math.sin(Math.PI * x) };
  for (const f of ['q', 's']) { M.CASCADE[f].a.forEach((a, i) => { let x = 0.5; for (let n = 0; n < 2 ** (i + 1); n += 1) x = top[f](a, x); near(x, 0.5, 1e-5); }); near(M.drift(f, 4.7), 1, 0.06); assert.ok(M.drift(f, 4) < 0.9 && M.drift(f, 5.5) > 1.1); }
  for (const n of whole(0, 6)) { const L = M.strips(0.3, n).sort((a, b) => a - b); assert.equal(L.length, 2 ** n); L.forEach((x, i) => { if (i) assert.ok(x - L[i - 1] >= 0.3 ** n - 1e-9); }); }
  near(M.dimension(0.25), 1.5, 1e-9);
  for (const n of whole(1, 8)) { assert.equal(M.laps(M.iterate(M.tent(2), n)), 2 ** n); for (const s of whole(10, 20)) { const G = M.iterate(M.tent(s / 10), n), l = M.laps(G); assert.ok(l <= 2 ** n && l >= (s / 10) ** n - 1e-9); } }
  near(M.law.reduce((a, b) => a + b, 0), 1, 1e-9); near(M.visits(7 / 40, 10000).mean, 0.5, 0.02); near(M.visits(0.75, 100).mean, 0.75, 1e-9);
  near(M.band(M.climb(0, 0.35)), 0, 1e-9); for (const p of whole(0, 20)) assert.ok(M.band(M.climb(0.9, p / 20)) < 1);
  const after = [3, 5, 7, 6, 8, 4, 2, 1], length = { a: 3, b: 4, c: 4, d: 5 };
  for (const k of ['a', 'b', 'c', 'd']) for (const n of whole(1, 8)) { const X = M.periodic(k, n); assert.equal(X.length % n, 0); if (after.indexOf(n) >= after.indexOf(length[k])) assert.ok(X.length > 0, `${k} ${n}`); }
  assert.equal(M.periodic('d', 3).length, 0); assert.equal(M.periodic('b', 3).length, 0); assert.ok(M.periodic('c', 3).length > 0);
});

test('Maass forms: values at equivalent points, walls, necks, Eisenstein sums, Hecke powers, counting', () => {
  const M = MAASS, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  near(M.bessel(0, 1), 0.42102443824, 1e-8);
  for (const [x, y] of [[0.3, 0.2], [0.49, 0.05], [7.2, 0.01]]) { const [u, v] = M.reduce(x, y); assert.ok(Math.abs(u) <= 0.5 && u * u + v * v >= 1 - 1e-9); }
  const a = M.candidate(13.7797513518907); near(a[1], 1.549304, 1e-4); near(a[5], a[1] * a[2], 1e-3); near(a[3], a[1] ** 2 - 1, 1e-3); assert.ok(M.compare(13.7797513518907).off < 0.01);
  assert.deepEqual(whole(0, 100).map((i) => 13 + i / 20).filter((r) => M.compare(r).off < 0.05), [13.8, 17.75]);
  near(M.wall(1, 4 * Math.PI), 2, 1e-9); assert.equal(M.wall(0, 5), Infinity);
  for (const m of whole(1, 6)) for (const l of whole(1, 29)) assert.ok(M.neck(l / 10, m) < M.neck((l + 1) / 10, m));
  const L = (s, f) => { let t = 0; for (let n = 1; n < 20000; n += 1) t += f(n) * n ** -s; return t; }, chi = (n) => (n % 2 ? 2 - (n % 4) : 0);
  for (const s of [2, 3]) near(M.sums(s)[59], (2 * L(s, () => 1) * L(s, chi)) / L(2 * s, () => 1), 2e-3);
  for (const k of whole(1, 31)) { const t = k / 10; M.powers(2 * Math.cos(t)).forEach((v, n) => near(v, Math.sin((n + 1) * t) / Math.sin(t), 1e-6)); }
  let gap = 0, n = 0; for (let r = 5; r < 23.5; r += 0.01) { gap += M.count(r) - M.better(r); n += 1; } near(gap / n, 0, 0.02);
});

test('Kähler geometry: squares, flow out of boxes, Betti numbers, a prescribed volume, centers of polygons', () => {
  const K = KAHLER, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  for (const a of whole(-15, 15)) for (const b of whole(5, 20)) { const J = K.turner(a / 10, b / 10); for (const i of [0, 1]) for (const j of [0, 1]) near(J[i][0] * J[0][j] + J[i][1] * J[1][j], i === j ? -1 : 0); assert.ok(J[1][0] > 0); }
  const closed = []; for (const f of '012') for (const g of '012') { const r = K.flow(f, g); if (r.first[0] === r.first[1] && r.second[0] === r.second[1]) closed.push(f + g); } assert.deepEqual(closed, ['00', '02', '10', '12']);
  near(K.flow('1', '0').first[0], whole(0, 9999).reduce((t, i) => t + (1 + ((i + 0.5) / 10000) ** 2) / 10000, 0), 1e-6);
  for (const c of whole(0, 3)) for (const d of whole(0, 3)) { const b = K.betti(c, d); assert.ok(b[0] <= b[1] && b[1] <= b[2] && b[3] === b[1]); } assert.deepEqual(K.betti(1, 1), [1, 2, 3, 2, 1]);
  for (const m of [0.6, 1, 1.3]) for (const A of [0, 0.5, 0.9]) { const q = K.potential(m, A), T = 2 * Math.PI, h = 1e-3; for (const x of [0.5, 2, 4, 6]) near((q.at(x + h) - 2 * q.at(x) + q.at(x - h)) / (h * h), m * (1 + A * Math.cos(x)) - 1, 1e-4); near(q.at(0), q.at(T - 1e-12), 1e-6); near(q.at(h) / h + q.at(-h) / h, q.jump, 1e-2); }
  const c = (k) => K.center(K.SURFACES[k]); for (const k of 'pqc') c(k).forEach((v) => near(v, 0)); c('a').forEach((v) => near(v, 1 / 12)); near(c('b')[0], -2 / 21); near(c('b')[1], 4 / 21); near(K.mean('a', (3 * Math.PI) / 4), 0);
});

test('Heegaard Floer homology: crossings, disks, correction terms, surgeries, torus knots', () => {
  const B = BIGON, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  for (const p of whole(1, 7)) for (const q of whole(0, 7)) if (B.gcd(p, q) === 1) assert.equal(new Set(B.crossings(p, q).map((x) => Math.round(x * p))).size, p);
  for (const k of whole(1, 3)) for (const h of whole(-8, 8)) { const w = B.wave(k, h / 10); assert.equal(w.points.length, Math.abs(h) < 5.5 ? 2 * k : 0); w.points.forEach((x) => near(h / 10 + B.WAVE * Math.sin(k * x), 0)); }
  const three = []; for (const z of 'ulo') for (const w of 'ulo') { const d = B.diagram(z, w); assert.equal(d.dimension % 2, 1); if (d.dimension === 3) three.push(z + w); d.counts.forEach((c, i) => { if (c) assert.equal(d.gradings[2 * i], d.gradings[1]); }); } assert.deepEqual(three, ['ul', 'lu']); assert.deepEqual(B.diagram('u', 'l').gradings, [1, 0, -1]);
  for (const p of whole(1, 12)) { const zeros = whole(0, p - 1).filter((i) => B.correction(p, i) === 0).length; assert.equal(zeros, { 1: 1, 4: 2, 9: 2 }[p] ?? 0); }
  for (const k of 'ote') for (const n of whole(-6, 5)) { const [a, b] = [B.surgery(k, n), B.surgery(k, n + 1)]; assert.equal(Math.abs(a - b), 1); assert.ok(a >= Math.abs(n) && (a - n) % 2 === 0); }
  assert.deepEqual([[3, 5], [3, 7], [4, 5], [4, 7], [5, 6]].map(([p, q]) => { const t = B.torusKnot(p, q); return [t.tau, 2 * t.half]; }), [[4, 8], [6, 8], [6, 8], [9, 14], [10, 16]]);
  for (const p of whole(2, 5)) for (const q of whole(2, 9)) { const t = B.torusKnot(p, q); assert.ok(t.half <= t.tau); }
});

test('Half-integral weight: signs of roots, squares, the Shimura lift, the plus space, L-values, Tunnell', () => {
  const C = COVERS, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  const minus = []; for (const g of 'sinu') for (const h of 'sinu') { const signs = whole(-15, 15).map((x) => C.branches(g, h, [x / 10, 0.9])); signs.forEach((b) => { near(Math.abs(b.product[0]), Math.abs(b.whole[0])); near(Math.abs(b.product[1]), Math.abs(b.whole[1])); }); assert.equal(new Set(signs.map((b) => b.sign)).size, 1); if (signs[0].sign < 0) minus.push(g + h); } assert.ok(['sn', 'ii', 'nn'].every((x) => minus.includes(x)) && !minus.includes('ss') && !minus.includes('us'));
  const sigma = (n, k) => whole(1, n).reduce((s, d) => s + (n % d ? 0 : d ** k), 0), R = (k) => C.squares(k); for (const n of [1, 3, 5, 7, 9, 11, 13, 15]) { assert.equal(R(4)[n], 8 * sigma(n, 1)); assert.equal(R(8)[n], 16 * sigma(n, 3)); } assert.deepEqual(whole(0, 16).filter((n) => R(3)[n] === 0), [7, 15]); assert.deepEqual([R(3)[2], R(3)[5], R(3)[11]], [12, 24, 24]);
  assert.deepEqual(C.TAU.slice(1, 8), [1, -24, 252, -1472, 4830, -6048, -16744]); for (const D of [1, 5, 8, 12, 13]) for (const n of whole(1, 7)) assert.equal(C.total(D, n), C.half(D) * C.TAU[n]);
  assert.deepEqual(whole(1, 17).map(C.half), [1, 0, 0, -56, 120, 0, 0, -240, 9, 0, 0, 1440, -1320, 0, 0, -704, -240]); for (const n of whole(1, 600)) if (n % 4 > 1) assert.ok(C.half(n) === 0);
  for (const v of C.VALUES) { near(v.L, v.square, 1e-6); assert.ok(v.L >= 0); } assert.equal(C.VALUES.reduce((a, b) => (a.L > b.L ? a : b)).D, 24);
  for (const [n, [a, b, c, d]] of Object.entries(C.TRIANGLES)) { assert.equal(a * a + b * b, c * c); assert.equal(a * b, 2 * +n * d * d); const t = C.tunnell(+n); assert.equal(t.A, 2 * t.B); } assert.deepEqual(whole(1, 50).filter((n) => C.tunnell(n).free && C.tunnell(n).A === 2 * C.tunnell(n).B), [5, 6, 7, 13, 14, 15, 21, 22, 23, 29, 30, 31, 34, 37, 38, 39, 41, 46, 47]);
});

test('The unit theorem: norms and logarithms, cubic fields, a regulator, ideals, continued fractions, smooth neighbours', () => {
  const U = UNITLOG, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  for (const [d, first] of [[2, 1 + Math.SQRT2], [3, 2 + Math.sqrt(3)], [6, 5 + 2 * Math.sqrt(6)]]) for (const a of whole(0, 7)) for (const b of whole(-4, 4)) { const e = U.element(d, a, b); if (Math.abs(e.norm) !== 1) continue; near(e.logs[0] + e.logs[1], 0, 1e-8); const k = e.logs[0] / Math.log(first); near(k, Math.round(k), 1e-7); }
  assert.deepEqual([U.cubic(-3, 1).rank, U.cubic(-3, 3).rank, U.cubic(0, -2).rank, U.cubic(-3, 2).whole], [2, 1, 1, -2]); for (const p of whole(-4, 4)) for (const q of whole(-5, 5)) assert.ok(U.cubic(p, q).rank > 0);
  for (const a of whole(-2, 2)) for (const b of whole(-2, 2)) near(U.logs(a, b).reduce((s, x) => s + x, 0), 0); near(U.REGULATOR, 0.849287, 1e-6);
  for (const D of Object.keys(U.FIELDS)) { const x = U.ideals(D); near(x.mean[199], U.limit(D), 0.03); assert.ok(x.count.every((c) => c >= 0)); assert.equal(D === '40', Math.max(...x.mean.slice(99)) > 1 && +D > 0); } assert.deepEqual(whole(1, 50).filter((n) => U.ideals('-163').count[n - 1]), [1, 4, 9, 16, 25, 36, 41, 43, 47, 49]);
  for (const d of whole(2, 31)) { if (Number.isInteger(Math.sqrt(d))) continue; for (const f of U.fractions(d)) { if (f.p < 1e7) assert.equal(f.p * f.p - d * f.q * f.q, f.value); if (d % 4 === 3) assert.notEqual(f.value, -1); } const k = U.fractions(d).find((f) => Math.abs(f.value) === 1); assert.ok(k); for (const q of whole(1, k.q - 1)) for (const n of [1, -1]) assert.ok(!Number.isInteger(Math.sqrt(d * q * q + n)), `${d}, ${q}`); }
  assert.deepEqual(whole(1, 5000).filter((n) => U.smooth(n, [2, 3]) && U.smooth(n + 1, [2, 3])), [1, 2, 3, 8]); assert.equal(Math.max(...whole(1, 5000).filter((n) => U.smooth(n, [2, 3, 5]) && U.smooth(n + 1, [2, 3, 5]))), 80);
});

test('Crystalline cohomology: torsion points, divided powers, lifts, traces, slopes, weakly admissible data', () => {
  const C = CRYSTAL, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const p of [5, 7, 11, 13]) for (const a of whole(0, p - 1)) for (const b of whole(0, p - 1)) { const c = C.curve(p, a, b); if (!c.smooth) continue; assert.ok(c.trace ** 2 <= 4 * p); assert.equal(((c.trace % p) + p) % p, C.powers(p, a, b)[p - 1]); assert.equal(C.torsion(p, a, b, p) === 1, c.trace === 0); assert.equal(C.torsion(p, a, b, 2), 4); }
  for (const p of [2, 3, 5]) for (const e of whole(1, 4)) assert.equal(whole(1, 16).every((n) => n / e > C.factorial(p, n)), e <= p - 1, `p = ${p}, e = ${e}`);
  for (const p of [3, 5]) { const lifts = new Set(); for (const u of whole(0, p * p - 1)) for (const v of whole(0, p * p - 1)) { const l = C.line(p, u, v); if (l && l.lift) lifts.add(l.slope); } assert.deepEqual([...lifts].sort((x, y) => x - y), whole(0, p - 1).map((k) => k * p)); }
  const seen = new Set(); for (const p of [2, 3, 5]) for (const a of whole(-6, 6)) for (const b of whole(-6, 12)) { const s = C.slopes(p, a, b); if (!s.sized) continue; seen.add(s.list.join()); [0, 0, 0, 1, 2].forEach((h, i) => assert.ok(s.hull[i] >= h)); } assert.deepEqual([...seen].sort(), ['0,0,1,1', '0,0.5,0.5,1', '0.5,0.5,0.5,0.5']);
  for (const a of whole(0, 3)) for (const b of whole(0, 3)) for (const w of whole(0, 6)) { assert.equal(C.admissible(a, b, w, 'g').all, w === a + b); assert.equal(C.admissible(a, b, w, '1').all, w === a && b === 0); assert.equal(C.admissible(a, b, w, '2').all, w === b && a === 0); }
});

test('Algebraic spaces: periodic functions, étale relations, lifts, maps of quotients, Hironaka, symmetries', () => {
  const A = ATLAS, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (x, y) => Math.abs(x - y) < 1e-9;
  for (const k of ['poly', 'trig']) for (const a of whole(-2, 2)) for (const b of whole(-2, 2)) assert.equal(A.periodic(k, a, b), whole(-7, 7).every((i) => near(A.func(k, a, b, i / 5), A.func(k, a, b, i / 5 + 1))), `${k} ${a} ${b}`);
  for (const k of ['same', 'sign', 'shift']) { const sizes = whole(-7, 7).map((i) => new Set(A.partners(k, i / 4).map(([y]) => y)).size); assert.equal(A.etale(k, false), new Set(sizes).size === 1); assert.equal(A.etale(k, true), new Set(sizes.filter((_, i) => i !== 7)).size === 1); }
  const t = whole(-9, 9); assert.deepEqual([t.filter((x) => A.lifts('q', x)), t.filter((x) => A.lifts('r', x)), t.filter((x) => A.lifts('c', x)).length], [[1, 4, 9], whole(1, 9), 18]);
  for (const k of ['line', 'sq']) for (const a of whole(-4, 4)) assert.equal(A.descends(k, a / 2), whole(0, 15).every((i) => A.together(k, a / 2, 0.25, i / 16)), `${k} ${a}`); assert.ok(A.together('sq', 1, 0, 0.5) && !A.together('sq', 1, 0, 0.25));
  for (const l of whole(1, 5)) for (const m of whole(1, 5)) for (const p of ['c', 'd']) for (const q of ['c', 'd']) { const z = A.pieces(p, q, l, m); for (const s of z) assert.equal(s.parts[0] + s.parts[1], s.broken === 'l' ? l : m); if (p !== q) assert.equal(z[0].parts[0] + z[1].parts[0], 0); }
  const fixed = (k, x) => (k === 'shift' ? whole(-5, 5).filter((n) => x + n === x).length : k === 'sign' ? [1, -1].filter((c) => c * x === x).length : x ? 1 : Infinity); for (const k of ['shift', 'sign', 'scale']) for (const x of whole(-3, 3)) assert.equal(A.symmetries(k, x), fixed(k, x));
});

test('Condensed mathematics: continuous families, step functions, series, shapes, digits, disks', () => {
  const C = CONDENSE, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  for (const k of ['near', 'jump', 'stop']) { const last = whole(900, 1000).map((i) => C.term(k, 6, i)); assert.equal(C.continuous(k, 'd'), last.every((x) => x === 0)); assert.equal(C.continuous(k, 'u'), last.every((x) => x < 0.01)); }
  assert.deepEqual([C.gap('all', 5), C.gap('three', 1), C.gap('three', 3)], [1 / 32, 0.375, 0]);
  for (const k of ['one', 'half', 'two', 'fact']) for (const t of ['r', 'p']) { const s = C.sizes(k, t), z = C.series(k, t); assert.equal(z.zero, s[9] < 0.11 && s[7] < 0.13); assert.ok(z.zero || !z.sum); } assert.deepEqual(C.sizes('fact', 'p').slice(0, 4), [1, 0.5, 0.5, 0.125]);
  for (const p of [0.5, 1, 2]) for (const a of whole(0, 11)) for (const b of whole(0, 11)) { const x = C.onBall(p, (a * Math.PI) / 6), y = C.onBall(p, (b * Math.PI) / 6); near(C.size(p, x), 1); if (p >= 1) assert.ok(C.size(p, [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2]) <= 1 + 1e-9); } near(C.size(0.5, [0.5, 0.5]), Math.SQRT2);
  for (const r of [0.6, 0.7, 0.8]) for (const a of whole(-2, 2)) for (const b of whole(-2, 2)) for (const c of whole(-2, 2)) for (const d of whole(-2, 2)) { const x = C.digits([a, b, c, d], r); assert.ok(x.weight >= Math.abs(x.value) ** -Math.log2(r) - 1e-9); }
  for (const k of ['one', 'pow', 'exp', 'sq']) for (const b of whole(-2, 2)) { const h = C.heights(k, b); assert.equal(C.converges(k, b), h[16] > 8 && h[8] > (k === 'sq' ? -1 : 6), `${k}, ${b}`); } assert.equal(C.heights('exp', 1)[16], 1);
});

test('Conformal and CR geometry: angles, scalar curvature, bumps, the Euler number, complex directions, heights', () => {
  const C = ANGLES, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  for (const a of whole(1, 4)) for (const b of whole(-2, 2)) for (const c of whole(1, 4)) { const all = [15, 60, 90, 135].map((s) => C.inner(a, b, c, s)); if (!all[0].positive) continue; assert.equal(all.every((x, i) => Math.abs(x.angle - [15, 60, 90, 135][i]) < 1e-6), all[0].conformal); }
  for (const n of [3, 4, 6]) { for (const r of [0, 0.5, 1, 3]) { near(C.scalar(n, (n - 2) / 2, r), 4 * n * (n - 1), 1e-6); const s = 0.75, u = (x) => (1 + x * x) ** -s, h = 1e-3, x = r + 0.2, lap = (u(x + h) - 2 * u(x) + u(x - h)) / h ** 2 + ((n - 1) / x) * ((u(x + h) - u(x - h)) / (2 * h)); near(C.scalar(n, s, x) / (((-4 * (n - 1)) / (n - 2)) * lap * u(x) ** (-(n + 2) / (n - 2))), 1, 1e-4); } const q = (2 * n) / (n - 2); assert.equal(C.bump(n, q, 8).critical, q); near(C.bump(n, q, 8).integral, 1); assert.ok(C.bump(n, q - 0.5, 8).integral < 1); }
  for (const [x, y] of [[2, 2], [2, -2], [-2, -2]]) for (const t of whole(1, 6)) { const p = C.parts(x, y, t); near(p.q + p.w, x * y); assert.ok(p.w > -1e-12); assert.equal(Math.abs(p.w) < 1e-12, x * y < 0 && t === 1); }
  for (const P of ['a', 'b', 'c']) { const hits = []; for (const a of whole(-2, 2)) for (const b of whole(-2, 2)) for (const c of whole(-2, 2)) for (const d of whole(-2, 2)) { const t = C.tangent(P, [a, b, c, d]); if (t.v === 0 && t.iv === 0) hits.push([a, b, c, d]); } const ok = { a: (v) => !v[0] && !v[1], b: (v) => v[0] === -v[2] && v[1] === -v[3], c: (v) => v[2] === v[1] && v[3] === -v[0] }[P]; assert.ok(hits.length === 25 && hits.every(ok)); }
  for (const m of whole(-2, 2)) for (const r of [0.5, 1, 2]) { const end = (k) => C.climb(C.loop(k, r), m)[120]; near(end('o'), -4 * m * Math.PI * r * r, 0.1); near(end('c'), -end('o')); near(end('e'), 0); } assert.deepEqual([C.boxes(1, 3), C.boxes(2, 4)], [81, 4096]);
});

test('Brill–Noether theory: pairs, mirrors, the rectangle, ranks, hooks, the Petri map, parameters', () => {
  const S = SPECIAL, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const a of whole(-4, 4)) for (const b of whole(-4, 4)) for (const c of whole(-4, 4)) assert.equal(S.dimension([a, b, c]), +(a + b === 0 || a + c === 0 || b + c === 0)); assert.equal(S.dimension([2, -2, 2, -2, 0]), 2);
  for (const g of whole(2, 7)) for (const d of whole(0, 2 * g - 2)) for (const r of whole(0, 5)) { const m = S.mirror(g, d, r); assert.deepEqual(S.mirror(g, ...m), [d, r]); if (m[1] >= 0) assert.equal(S.place(g, ...m) === 'ok', S.place(g, d, r) === 'ok'); assert.equal(S.place(g, d, r) === 'low', m[1] < -1); }
  for (const g of whole(2, 12)) for (const r of whole(1, 4)) for (const d of whole(2, Math.min(12, g + r))) { const x = S.rho(g, r, d); assert.equal(x.rho, g - (r + 1) * (g - d + r)); assert.equal(x.rho, S.rho(g, g - d + r - 1, 2 * g - 2 - d).rho); }
  for (const s of whole(-3, 3)) for (const t of whole(-3, 3)) for (const c of whole(-2, 2)) for (const e of whole(-2, 2)) { const m = [s, t, t + c, s + e]; assert.equal(S.rank(...[s, t, c, e]), m[0] * m[3] - m[1] * m[2] ? 2 : +m.some(Boolean)); }
  const fill = (shape, b, n) => (n ? shape.reduce((t, x, i) => t + (x && (i === shape.length - 1 || shape[i + 1] < x) ? fill(shape.map((y, k) => y - +(k === i)), b, n - 1) : 0), 0) : 1); for (const a of [2, 3]) for (const b of whole(1, 5)) assert.equal(S.count(a, b), fill(Array(a).fill(b), b, a * b));
  for (const g of whole(2, 7)) for (const r of whole(0, g - 1)) { const p = S.petri(g, r); assert.equal(p.different, g); assert.equal(p.kernel, r * (g - 1 - r)); }
  for (const g of whole(3, 9)) for (const k of whole(2, 7)) assert.equal(S.family(g, k).maps - S.family(g, k).all, g - 2 * (g - k + 1));
});

test('Wavelets: means, details of a jump, filters, the pyramid, Haar and Fourier, noise, lifting, two filters', () => {
  const S = WAVELET, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} ${y}`), dot = (v, w) => v.reduce((s, x, i) => s + x * (w[i] ?? 0), 0);
  for (const j of whole(0, 6)) { assert.equal(S.means('a', j).error === 0, j >= 3); assert.ok(S.means('b', j).error > 0); } assert.ok(S.means('bump', 5).error < 0.03 && S.means('bump', 4).error > 0.03);
  for (const a of whole(1, 31)) { const rows = S.jump(a).map(S.many); let v = 0; while (a % 2 ** (v + 1) === 0) v += 1; assert.ok(rows.every((n) => n <= 1)); assert.equal(rows.filter(Boolean).length, 5 - v); near(S.jump(a).flat().reduce((s, x) => s + x * x, 0) + (1 - a / 32) ** 2, 1 - a / 32); }
  for (const t of whole(0, 35)) { const h = S.filter(10 * t); near(dot(h, h), 1); near(h[0] * h[2] + h[1] * h[3], 0); near(h.reduce((s, x) => s + x, 0), Math.SQRT2); assert.equal(Math.abs(S.lineMoment(h)) < 1e-9, t === 6 || t === 30); near(S.scaling(h).reduce((s, x) => s + x, 0) / 64, 1); } near(S.filter(60)[0], (1 + Math.sqrt(3)) / (4 * Math.SQRT2));
  for (const s of [[4, 2, 1, 5], [4, 4, 2, 2], [0, 7, 8, 3]]) { const [m, d, x, y] = S.pyramid(s); assert.deepEqual([m + d + x, m + d - x, m - d + y, m - d - y], s); }
  for (const k of ['jump', 'wave']) for (const a of whole(1, 8)) { const v = S.sixteen(k, a), e = dot(v, v); near(dot(S.haar(v), S.haar(v)), e); near(dot(S.fourier(v), S.fourier(v)), e); } assert.deepEqual([1, 3, 5, 7].map((a) => S.many(S.fourier(S.sixteen('jump', a)))), [16, 16, 16, 16]); assert.equal(S.many(S.fourier(S.sixteen('wave', 8))), 1);
  for (const s of whole(0, 4)) { const x = S.clean(s, 0); x.a.forEach((y, i) => near(y, x.y[i])); } assert.ok(S.clean(3, 2.5).after < S.clean(3, 2.5).before / 2);
  for (const k of ['line', 'bow', 'rough']) for (const p of ['left', 'mean']) for (const w of [false, true]) { const x = S.lift(k, p, w); x.back.forEach((y, i) => near(y, x.s[i])); if (w) assert.ok(x.a.every(Number.isInteger)); } assert.deepEqual(S.lift('bow', 'mean', false).d, [1, 1, 1, 1]);
  for (const a of whole(-3, 3)) for (const b of whole(-8, 8)) for (const c of whole(0, 12)) { const [x, y] = S.pair(a, b, c); assert.equal(x === 1 && y === 0, b === -2 * a && c === 8 + 2 * a); }
});

test('Cocartesian fibrations: lifts, best lifts, images, the Grothendieck construction, Yoneda, orbits', () => {
  const L = ARROWLIFT, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), three = whole(0, 63).map((n) => [n % 4, (n >> 2) % 4, n >> 4]);
  for (const f of three.filter((t) => t.every((x) => x > 0))) assert.equal([1, 2, 3].reduce((s, y) => s + L.back(f, y).length, 0), 3);
  for (const k of ['double', 'root', 'more']) for (const x of whole(0, 4)) assert.equal(L.least(k, x), whole(0, 9).find((y) => L.allowed(k, x, y)), `${k} ${x}`);
  for (const x of whole(0, 4)) { const all = whole(0, 24).map((n) => [n % 5, Math.floor(n / 5)]); assert.deepEqual([L.smallest('box', x).length, L.smallest('sum', x).length, L.smallest('or', x).length], [1, x + 1, x ? 2 : 1]); for (const k of ['or', 'sum', 'box']) for (const y of all) assert.equal(L.over(k, x, y), L.smallest(k, x).some((m) => m[0] <= y[0] && m[1] <= y[1])); }
  for (const n of whole(0, 31)) { const A = whole(1, 5).filter((x) => (n >> (x - 1)) & 1), B = L.push(L.F, A); assert.deepEqual(L.push(L.G, B), L.push(L.F.map((y) => L.G[y - 1]), A)); for (const m of whole(0, 15)) { const C = whole(1, 4).filter((y) => (m >> (y - 1)) & 1); assert.equal(B.every((y) => C.includes(y)), A.every((x) => L.pull(L.F, C).includes(x))); } }
  for (const f of three) { const on = (x, y) => f[x] <= y; let ok = true, n = 0; for (const x of whole(0, 2)) for (const y of whole(0, 3)) { n += on(x, y); if (x && on(x, y) && !on(x - 1, y)) ok = false; } assert.deepEqual(L.glue(f), { arrows: n, closed: ok }); } assert.equal(three.filter((f) => L.glue(f).closed).length, 20);
  for (const e of ['a', 'b', 'c', 'd']) assert.equal(whole(0, 8).filter((n) => L.walk(e, (n % 3) + 1, Math.floor(n / 3) + 1)).length, 1);
  for (const s of [1, 2, 3, 6]) { const act = (g, x) => (x + g) % s, fixed = whole(0, 5).filter((g) => act(g, 0) === 0).length, a = L.action([1, 2, 3, 6].map((t) => +(t === s))); assert.ok(Math.abs(a.six / 6 - 1 / fixed) < 1e-12); assert.equal(a.points, s); }
});

test('Gröbner bases: orders, division, staircases, S-polynomials, the algorithm, elimination, curves', () => {
  const S = STAIRS, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), all = whole(0, 12).flatMap((a) => whole(0, 12).map((b) => [a, b])), at = (p, x, y) => p.reduce((s, [a, b, c]) => s + c * x ** a * y ** b, 0);
  for (const [a, b] of [[0, 0], [0, 3], [1, 2], [3, 1], [2, 4]]) { assert.equal(S.smaller('deg', a, b), all.filter((m) => S.compare('deg', m, [a, b]) < 0).length); if (!a) assert.equal(S.smaller('lex', a, b), all.filter((m) => S.compare('lex', m, [a, b]) < 0).length); } assert.equal(S.smaller('lex', 1, 0), Infinity);
  const end = (f, g) => S.show(S.divide('lex', S.DIVIDENDS[f], g).at(-1).r); assert.deepEqual(['a', 'b', 'c'].map((f) => [end(f, [S.G1, S.G2]), end(f, [S.G2, S.G1])]), [['x + y + 1', '2x + 1'], ['−x + y', '0'], ['1', 'x²']]);
  for (const a of whole(1, 6)) for (const b of whole(1, 5)) for (const c of whole(1, 4)) for (const d of whole(1, 5)) assert.equal(S.standard([[a, 0], [b, c], [0, d]]), whole(0, a - 1).flatMap((x) => whole(0, d - 1).map((y) => x < b || y < c)).filter(Boolean).length); assert.equal(S.standard([[1, 1]]), Infinity);
  for (const a of whole(1, 3)) for (const d of whole(1, 3)) assert.equal(S.binomials(a, 0, 0, d).r.length, 0); assert.equal(S.show(S.binomials(1, 3, 1, 1).r), 'y² − 1');
  for (const o of ['lex', 'deg']) for (const [k, n] of [['hyp', 4], ['two', 2], ['par', 4]]) { const g = S.buchberger(o, S.SYSTEMS[k]).at(-1); assert.equal(S.standard(g.map((q) => q[0])), n); for (const p of g) for (const q of g) assert.equal(S.remainder(o, S.spair(o, p, q), g).length, 0); } assert.equal(S.show(S.buchberger('lex', S.SYSTEMS.hyp).at(-1)[3]), 'y⁴ − y² + 1');
  for (const a of whole(-3, 3)) for (const b of whole(-3, 3)) for (const y of S.shadow(a, b).y) { assert.ok(Math.abs((a * y + b) ** 2 + y * y - 4) < 1e-9); assert.ok(Math.abs(at([[0, 2, S.shadow(a, b).c[0]], [0, 1, S.shadow(a, b).c[1]], [0, 0, S.shadow(a, b).c[2]]], 0, y)) < 1e-9); }
  for (const a of whole(1, 4)) for (const b of whole(1, 4)) { const e = S.implicit(a, b); assert.equal(a * e.p, b * e.q); } assert.deepEqual([[2, 3], [2, 4], [4, 2]].map(([a, b]) => Object.values(S.implicit(a, b))), [[3, 2, true], [2, 1, false], [1, 2, false]]);
});

test('Khovanov homology: circles, signs, homology of two knots, Euler sums, squares, webs', () => {
  const S = RESOLVE, corners = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => [v >> 2, (v >> 1) & 1, v & 1]), whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const k of ['tre', 'un', 'mir']) for (const b of corners) for (const c of [0, 1, 2]) if (!b[c]) assert.equal(Math.abs(S.circles(k, b).n - S.circles(k, b.map((x, i) => (i === c ? 1 : x))).n), 1); assert.deepEqual(corners.map((b) => S.circles('tre', b).n), [2, 1, 1, 2, 1, 2, 2, 3]);
  const nonzero = (k, p) => Object.fromEntries(Object.entries(S.homology(k, p)).filter(([, v]) => v[1]).map(([a, v]) => [a, v[1]]));
  assert.deepEqual(nonzero('tre', 10007), { '0,1': 1, '0,3': 1, '2,5': 1, '3,9': 1 }); assert.deepEqual(nonzero('tre', 2), { '0,1': 1, '0,3': 1, '2,5': 1, '2,7': 1, '3,7': 1, '3,9': 1 }); for (const p of [2, 10007]) assert.deepEqual(nonzero('un', p), { '0,1': 1, '0,-1': 1 }); assert.deepEqual(nonzero('mir', 10007), { '0,-1': 1, '0,-3': 1, '-2,-5': 1, '-3,-9': 1 });
  for (const k of ['tre', 'un', 'mir']) for (const p of [2, 10007]) for (const j of whole(-5, 4)) { const e = S.euler(k, p, 2 * j + 1).sums; assert.equal(e[0], e[1]); } assert.deepEqual([1, 3, 5, 7, 9].map((j) => S.euler('tre', 10007, j).sums[1]), [1, 1, 1, 0, -1]);
  assert.equal(S.square('11', [1, 1, 1, -1]).c, 0); assert.equal(S.square('1X', [-1, 1, 1, -1]).c, -2);
  for (const t of [-1, 0, 1, 2]) for (const a of whole(-4, 4)) for (const b of whole(-4, 4)) { const s = S.squareOf(a, b, t), own = s[0] === 2 * a && s[1] === 2 * b; assert.equal(own, (b === 0 && (a === 0 || a === 2)) || (t === 1 && a === 1 && Math.abs(b) === 1)); }
  for (const n of whole(1, 5)) { const total = (w) => S.webs(w, n).reduce((s, x) => s + x, 0); assert.deepEqual(['circle', 'two', 'theta'].map(total), [n, n * n, n * (n - 1)]); assert.deepEqual([...S.webs('theta', n)].reverse(), S.webs('theta', n)); }
});

test('Semigroups of operators: one step or two, quotients, steps, rays, sources, blow-up', () => {
  const S = EVOLVE, whole = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  for (const s of [0, 0.2, 0.5]) for (const t of [0, 0.3, 1]) { assert.equal(S.gap('heat', s, t), 0); assert.equal(S.gap('shift', s, t), 0); assert.equal(S.gap('odd', s, t) > 0, s * t > 0); }
  for (const j of whole(1, 8)) near(S.quotient('jump', j).size, Math.sqrt(2 * 2 ** j)); for (const k of ['wave', 'tent']) assert.ok(S.quotient(k, 8).error < S.quotient(k, 7).error); near(S.quotient('wave', 8).size, Math.PI * Math.SQRT2, 0.01);
  for (const k of whole(1, 5)) { near(S.steps('forward', 1e6, 1, k), Math.exp(-k * k), 1e-3); near(S.steps('backward', 1e6, 1, k), Math.exp(-k * k), 1e-3); } for (const n of whole(1, 20)) { assert.ok(S.worst('backward', n, 1) <= 0.5); assert.equal(Math.abs(S.steps('forward', n, 1, 5)) <= 1, n >= 13); }
  near(S.factor(5, 0.4, 0), Math.exp(-10)); assert.equal(S.factor(5, 1, 90), 1); near(S.factor(2, 0.5, 180), Math.exp(2)); for (const s of [0.1, 0.4]) near(S.factor(3, s + 0.2, 40), S.factor(3, s, 40) * S.factor(3, 0.2, 40));
  for (const p of [[16, 0, 0, 0], [0, 0, 0, 6], [4, 2, 0, 1]]) for (const t of [3, 3.5]) near(S.amount(p, t + 0.5), S.amount(p, t) / Math.SQRT2); assert.equal(S.amount([16, 0, 0, 0], 4), 1); assert.equal(S.amount([0, 0, 12, 0], 4), 3);
  const F = { sq: (u) => u * u, low: (u) => u * u - u, sin: Math.sin }; for (const k of ['sq', 'low', 'sin']) for (const u0 of [0, 0.5, 1, 1.5, 3]) { const { u, end } = S.flow(k, u0), t = Math.min(1, end / 2); near(u(0), u0); near((u(t + 1e-5) - u(t - 1e-5)) / 2e-5, F[k](u(t)), 1e-4); if (end < 9) assert.ok(u(end * 0.9999) > 1000); }
});
