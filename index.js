import { map, pipe } from "riocuru";
import noAssignStateMutation from "./rules/noAssignStateMutation.js";
import noBareConsoleStage from "./rules/noBareConsoleStage.js";
import noBlockArrow from "./rules/noBlockArrow.js";
import noClass from "./rules/noClass.js";
import noFunctionDeclaration from "./rules/noFunctionDeclaration.js";
import noCallInTemplate from "./rules/noCallInTemplate.js";
import noCallpropCollection from "./rules/noCallpropCollection.js";
import noCallpropMethod from "./rules/noCallpropMethod.js";
import noComposeData from "./rules/noComposeData.js";
import noNestedCurriedCall from "./rules/noNestedCurriedCall.js";
import noComputedCallpropArgument from "./rules/noComputedCallpropArgument.js";
import noComputedMethodArgument from "./rules/noComputedMethodArgument.js";
import noConsecutiveCollectionStages from "./rules/noConsecutiveCollectionStages.js";
import noCopySpread from "./rules/noCopySpread.js";
import noDataLastCombinator from "./rules/noDataLastCombinator.js";
import noDestructureCall from "./rules/noDestructureCall.js";
import noDestructurePipeWrapper from "./rules/noDestructurePipeWrapper.js";
import noDestructureRebuild from "./rules/noDestructureRebuild.js";
import noDuplicateSwitchcaseCall from "./rules/noDuplicateSwitchcaseCall.js";
import noDynamicBracketLookup from "./rules/noDynamicBracketLookup.js";
import noEagerCombinator from "./rules/noEagerCombinator.js";
import noEagerComputedPipe from "./rules/noEagerComputedPipe.js";
import noEagerFunctionPipe from "./rules/noEagerFunctionPipe.js";
import noEmptyDefaultsDeep from "./rules/noEmptyDefaultsDeep.js";
import noFilterNot from "./rules/noFilterNot.js";
import noImperativeControlFlow from "./rules/noImperativeControlFlow.js";
import noIncompatibleLazy from "./rules/noIncompatibleLazy.js";
import noInlineCallArgument from "./rules/noInlineCallArgument.js";
import noInlineConfigCall from "./rules/noInlineConfigCall.js";
import noInlineNegation from "./rules/noInlineNegation.js";
import noLogicalOperators from "./rules/noLogicalOperators.js";
import noManualIncludes from "./rules/noManualIncludes.js";
import noManualOmit from "./rules/noManualOmit.js";
import noManualPick from "./rules/noManualPick.js";
import noManualSpreadAssign from "./rules/noManualSpreadAssign.js";
import noMapGet from "./rules/noMapGet.js";
import noMapTap from "./rules/noMapTap.js";
import noMethodChain from "./rules/noMethodChain.js";
import noMethodWrapper from "./rules/noMethodWrapper.js";
import noMultiArgCallback from "./rules/noMultiArgCallback.js";
import noMultipleParams from "./rules/noMultipleParams.js";
import noMutableBinding from "./rules/noMutableBinding.js";
import noNestedCallArrow from "./rules/noNestedCallArrow.js";
import noObjOfAssign from "./rules/noObjOfAssign.js";
import noObjectAssignMutation from "./rules/noObjectAssignMutation.js";
import noPassthroughWrapper from "./rules/noPassthroughWrapper.js";
import noFinally from "./rules/noFinally.js";
import noPipeChain from "./rules/noPipeChain.js";
import noPipeInBinary from "./rules/noPipeInBinary.js";
import noRedundantPipeForward from "./rules/noRedundantPipeForward.js";
import noRedundantPromiseAll from "./rules/noRedundantPromiseAll.js";
import noSelectorParam from "./rules/noSelectorParam.js";
import noSimpleTransform from "./rules/noSimpleTransform.js";
import noSpreadAccumulator from "./rules/noSpreadAccumulator.js";
import noStrictEquality from "./rules/noStrictEquality.js";
import noTemplatePrependAppend from "./rules/noTemplatePrependAppend.js";
import noTernary from "./rules/noTernary.js";
import noStringConcat from "./rules/noStringConcat.js";
import noSwitchcaseThunks from "./rules/noSwitchcaseThunks.js";
import noSwitchcaseWithoutDefault from "./rules/noSwitchcaseWithoutDefault.js";
import noSync from "./rules/noSync.js";
import noUnnecessaryLazy from "./rules/noUnnecessaryLazy.js";
import noTransducerPipe from "./rules/noTransducerPipe.js";
import noTypeof from "./rules/noTypeof.js";
import preferAllArguments from "./rules/preferAllArguments.js";
import preferAll from "./rules/preferAll.js";
import preferCurriedFunction from "./rules/preferCurriedFunction.js";
import preferCurriedMethod from "./rules/preferCurriedMethod.js";
import preferApplyTo from "./rules/preferApplyTo.js";
import preferConstantBranch from "./rules/preferConstantBranch.js";
import preferFind from "./rules/preferFind.js";
import { preferDifference, preferIntersection, preferExcludes, preferNone, preferIsNotEmpty } from "./rules/collectionShortcuts.js";
import preferCompact from "./rules/preferCompact.js";
import preferClamp from "./rules/preferClamp.js";
import preferSumBy from "./rules/preferSumBy.js";
import preferChunk from "./rules/preferChunk.js";
import preferSum from "./rules/preferSum.js";
import preferLines from "./rules/preferLines.js";
import preferRange from "./rules/preferRange.js";
import preferMinMax from "./rules/preferMinMax.js";
import preferCount from "./rules/preferCount.js";
import preferFilterMap from "./rules/preferFilterMap.js";
import preferMapKeys from "./rules/preferMapKeys.js";
import preferLastSlice from "./rules/preferLastSlice.js";
import preferZip from "./rules/preferZip.js";
import preferPairwise from "./rules/preferPairwise.js";
import preferFindIndex from "./rules/preferFindIndex.js";
import preferFirstLast from "./rules/preferFirstLast.js";
import preferGet from "./rules/preferGet.js";
import preferIsEmpty from "./rules/preferIsEmpty.js";
import preferKeysValues from "./rules/preferKeysValues.js";
import preferEvolve from "./rules/preferEvolve.js";
import preferLazy from "./rules/preferLazy.js";
import preferObjOf from "./rules/preferObjOf.js";
import preferReduceRight from "./rules/preferReduceRight.js";
import preferSet from "./rules/preferSet.js";
import preferSize from "./rules/preferSize.js";
import preferSortKeys from "./rules/preferSortKeys.js";
import preferString from "./rules/preferString.js";
import preferVariadicPipe from "./rules/preferVariadicPipe.js";
import preferWhenUnless from "./rules/preferWhenUnless.js";

export const rules = {
  "no-bare-console-stage": noBareConsoleStage,
  "no-block-arrow": noBlockArrow,
  "no-class": noClass,
  "no-function-declaration": noFunctionDeclaration,
  "no-callprop-collection": noCallpropCollection,
  "no-callprop-method": noCallpropMethod,
  "no-compose-data": noComposeData,
  "no-nested-curried-call": noNestedCurriedCall,
  "no-computed-callprop-argument": noComputedCallpropArgument,
  "no-computed-method-argument": noComputedMethodArgument,
  "no-consecutive-collection-stages": noConsecutiveCollectionStages,
  "no-data-last-combinator": noDataLastCombinator,
  "no-destructure-call": noDestructureCall,
  "no-destructure-pipe-wrapper": noDestructurePipeWrapper,
  "no-destructure-rebuild": noDestructureRebuild,
  "no-duplicate-switchcase-call": noDuplicateSwitchcaseCall,
  "no-dynamic-bracket-lookup": noDynamicBracketLookup,
  "no-eager-combinator": noEagerCombinator,
  "no-eager-computed-pipe": noEagerComputedPipe,
  "no-eager-function-pipe": noEagerFunctionPipe,
  "no-empty-defaults-deep": noEmptyDefaultsDeep,
  "no-filter-not": noFilterNot,
  "no-imperative-control-flow": noImperativeControlFlow,
  "no-incompatible-lazy": noIncompatibleLazy,
  "no-inline-call-argument": noInlineCallArgument,
  "no-inline-config-call": noInlineConfigCall,
  "no-inline-negation": noInlineNegation,
  "no-logical-operators": noLogicalOperators,
  "no-manual-includes": noManualIncludes,
  "no-manual-omit": noManualOmit,
  "no-manual-pick": noManualPick,
  "no-manual-spread-assign": noManualSpreadAssign,
  "no-map-get": noMapGet,
  "no-map-tap": noMapTap,
  "no-method-chain": noMethodChain,
  "no-method-wrapper": noMethodWrapper,
  "no-multi-arg-callback": noMultiArgCallback,
  "no-multiple-params": noMultipleParams,
  "no-mutable-binding": noMutableBinding,
  "no-nested-call-arrow": noNestedCallArrow,
  "no-obj-of-assign": noObjOfAssign,
  "no-object-assign-mutation": noObjectAssignMutation,
  "no-assign-state-mutation": noAssignStateMutation,
  "no-copy-spread": noCopySpread,
  "no-passthrough-wrapper": noPassthroughWrapper,
  "no-finally": noFinally,
  "no-pipe-chain": noPipeChain,
  "no-pipe-in-binary": noPipeInBinary,
  "no-redundant-pipe-forward": noRedundantPipeForward,
  "no-redundant-promise-all": noRedundantPromiseAll,
  "no-selector-param": noSelectorParam,
  "no-simple-transform": noSimpleTransform,
  "no-spread-accumulator": noSpreadAccumulator,
  "no-strict-equality": noStrictEquality,
  "no-string-concat": noStringConcat,
  "no-call-in-template": noCallInTemplate,
  "no-template-prepend-append": noTemplatePrependAppend,
  "no-ternary": noTernary,
  "no-switchcase-thunks": noSwitchcaseThunks,
  "no-switchcase-without-default": noSwitchcaseWithoutDefault,
  "no-sync": noSync,
  "no-unnecessary-lazy": noUnnecessaryLazy,
  "no-transducer-pipe": noTransducerPipe,
  "no-typeof": noTypeof,
  "prefer-all": preferAll,
  "prefer-all-arguments": preferAllArguments,
  "prefer-curried-function": preferCurriedFunction,
  "prefer-curried-method": preferCurriedMethod,
  "prefer-apply-to": preferApplyTo,
  "prefer-constant-branch": preferConstantBranch,
  "prefer-find": preferFind,
  "prefer-compact": preferCompact,
  "prefer-difference": preferDifference,
  "prefer-intersection": preferIntersection,
  "prefer-excludes": preferExcludes,
  "prefer-none": preferNone,
  "prefer-clamp": preferClamp,
  "prefer-sum-by": preferSumBy,
  "prefer-chunk": preferChunk,
  "prefer-is-not-empty": preferIsNotEmpty,
  "prefer-sum": preferSum,
  "prefer-lines": preferLines,
  "prefer-range": preferRange,
  "prefer-min-max": preferMinMax,
  "prefer-count": preferCount,
  "prefer-filter-map": preferFilterMap,
  "prefer-map-keys": preferMapKeys,
  "prefer-last-slice": preferLastSlice,
  "prefer-zip": preferZip,
  "prefer-pairwise": preferPairwise,
  "prefer-find-index": preferFindIndex,
  "prefer-first-last": preferFirstLast,
  "prefer-get": preferGet,
  "prefer-is-empty": preferIsEmpty,
  "prefer-keys-values": preferKeysValues,
  "prefer-evolve": preferEvolve,
  "prefer-lazy": preferLazy,
  "prefer-obj-of": preferObjOf,
  "prefer-reduce-right": preferReduceRight,
  "prefer-set": preferSet,
  "prefer-size": preferSize,
  "prefer-sort-keys": preferSortKeys,
  "prefer-string": preferString,
  "prefer-variadic-pipe": preferVariadicPipe,
  "prefer-when-unless": preferWhenUnless,
};

const plugin = {
  meta: {
    name: "eslint-plugin-riocuru",
    version: "0.78.0",
  },
  rules,
  configs: {},
};

const runtimeGlobals = pipe(
  globalThis,
  Object.getOwnPropertyNames,
  map((name) => [name, "readonly"]),
  Object.fromEntries,
);

export const configs = {
  recommended: [
    {
      plugins: { riocuru: plugin },
      languageOptions: {
        globals: runtimeGlobals,
      },
      rules: {
        "no-const-assign": "error",
        "no-dupe-args": "error",
        "no-dupe-keys": "error",
        "no-duplicate-case": "error",
        "no-func-assign": "error",
        "no-import-assign": "error",
        "no-loss-of-precision": "error",
        "no-obj-calls": "error",
        "no-self-assign": "error",
        "no-self-compare": "error",
        "no-undef": "error",
        "no-unexpected-multiline": "error",
        "no-unreachable": "error",
        "no-unsafe-optional-chaining": "error",
        "use-isnan": "error",
        "valid-typeof": "error",
        "riocuru/no-bare-console-stage": "error",
        "riocuru/no-block-arrow": "error",
        "riocuru/no-class": "error",
        "riocuru/no-function-declaration": "error",
        "riocuru/no-callprop-collection": "error",
        "riocuru/no-callprop-method": "error",
        "riocuru/no-compose-data": "error",
        "riocuru/no-nested-curried-call": "error",
        "riocuru/no-computed-callprop-argument": "error",
        "riocuru/no-computed-method-argument": "error",
        "riocuru/no-consecutive-collection-stages": "error",
        "riocuru/no-data-last-combinator": "error",
        "riocuru/no-destructure-call": "error",
        "riocuru/no-destructure-pipe-wrapper": "error",
        "riocuru/no-destructure-rebuild": "error",
        "riocuru/no-duplicate-switchcase-call": "error",
        "riocuru/no-dynamic-bracket-lookup": "error",
        "riocuru/no-eager-combinator": "error",
        "riocuru/no-eager-computed-pipe": "error",
        "riocuru/no-eager-function-pipe": "error",
        "riocuru/no-empty-defaults-deep": "error",
        "riocuru/no-filter-not": "error",
        "riocuru/no-imperative-control-flow": "error",
        "riocuru/no-incompatible-lazy": "error",
        "riocuru/no-inline-call-argument": "error",
        "riocuru/no-inline-config-call": "error",
        "riocuru/no-inline-negation": "error",
        "riocuru/no-logical-operators": "error",
        "riocuru/no-manual-includes": "error",
        "riocuru/no-manual-omit": "error",
        "riocuru/no-manual-pick": "error",
        "riocuru/no-manual-spread-assign": "error",
        "riocuru/no-map-get": "error",
        "riocuru/no-map-tap": "error",
        "riocuru/no-method-chain": "error",
        "riocuru/no-method-wrapper": "error",
        "riocuru/no-multi-arg-callback": "error",
        "riocuru/no-multiple-params": "error",
        "riocuru/no-mutable-binding": "error",
        "riocuru/no-nested-call-arrow": "error",
        "riocuru/no-obj-of-assign": "error",
        "riocuru/no-object-assign-mutation": "error",
        "riocuru/no-assign-state-mutation": "error",
        "riocuru/no-copy-spread": "error",
        "riocuru/no-passthrough-wrapper": "error",
        "riocuru/no-finally": "error",
        "riocuru/no-pipe-chain": "error",
        "riocuru/no-pipe-in-binary": "error",
        "riocuru/no-redundant-pipe-forward": "error",
        "riocuru/no-redundant-promise-all": "error",
        "riocuru/no-selector-param": "error",
        "riocuru/no-simple-transform": "error",
        "riocuru/no-spread-accumulator": "error",
        "riocuru/no-strict-equality": "error",
        "riocuru/no-string-concat": "error",
        "riocuru/no-call-in-template": "error",
        "riocuru/no-template-prepend-append": "error",
        "riocuru/no-ternary": "error",
        "riocuru/no-switchcase-thunks": "error",
        "riocuru/no-switchcase-without-default": "error",
        "riocuru/no-sync": "error",
        "riocuru/no-unnecessary-lazy": "warn",
        "riocuru/no-transducer-pipe": "error",
        "riocuru/no-typeof": "error",
        "riocuru/prefer-all": "error",
        "riocuru/prefer-all-arguments": "error",
        "riocuru/prefer-curried-function": "error",
        "riocuru/prefer-curried-method": "error",
        "riocuru/prefer-apply-to": "error",
        "riocuru/prefer-constant-branch": "error",
        "riocuru/prefer-evolve": "warn",
        "riocuru/prefer-find": "error",
        "riocuru/prefer-compact": "error",
        "riocuru/prefer-difference": "error",
        "riocuru/prefer-intersection": "error",
        "riocuru/prefer-excludes": "warn",
        "riocuru/prefer-none": "warn",
        "riocuru/prefer-clamp": "warn",
        "riocuru/prefer-sum-by": "warn",
        "riocuru/prefer-chunk": "error",
        "riocuru/prefer-is-not-empty": "warn",
        "riocuru/prefer-sum": "error",
        "riocuru/prefer-lines": "error",
        "riocuru/prefer-range": "error",
        "riocuru/prefer-min-max": "error",
        "riocuru/prefer-count": "error",
        "riocuru/prefer-filter-map": "error",
        "riocuru/prefer-map-keys": "warn",
        "riocuru/prefer-last-slice": "error",
        "riocuru/prefer-zip": "warn",
        "riocuru/prefer-pairwise": "error",
        "riocuru/prefer-find-index": "error",
        "riocuru/prefer-first-last": "error",
        "riocuru/prefer-get": "error",
        "riocuru/prefer-is-empty": "error",
        "riocuru/prefer-keys-values": "error",
        "riocuru/prefer-obj-of": "error",
        "riocuru/prefer-reduce-right": "error",
        "riocuru/prefer-set": "error",
        "riocuru/prefer-size": "error",
        "riocuru/prefer-sort-keys": "error",
        "riocuru/prefer-string": "error",
        "riocuru/prefer-variadic-pipe": "error",
        "riocuru/prefer-when-unless": "error",
      },
    },
  ],
};

plugin.configs = configs;

export default plugin;
