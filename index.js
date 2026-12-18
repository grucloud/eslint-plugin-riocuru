import noBareConsoleStage from "./rules/noBareConsoleStage.js";
import noBlockArrow from "./rules/noBlockArrow.js";
import noCallpropCollection from "./rules/noCallpropCollection.js";
import noComposeData from "./rules/noComposeData.js";
import noNestedCurriedCall from "./rules/noNestedCurriedCall.js";
import noComputedCallpropArgument from "./rules/noComputedCallpropArgument.js";
import noConsecutiveCollectionStages from "./rules/noConsecutiveCollectionStages.js";
import noDataLastCombinator from "./rules/noDataLastCombinator.js";
import noDestructureCall from "./rules/noDestructureCall.js";
import noDestructurePipeWrapper from "./rules/noDestructurePipeWrapper.js";
import noDynamicBracketLookup from "./rules/noDynamicBracketLookup.js";
import noEagerCombinator from "./rules/noEagerCombinator.js";
import noEagerComputedPipe from "./rules/noEagerComputedPipe.js";
import noEagerFunctionPipe from "./rules/noEagerFunctionPipe.js";
import noEmptyDefaultsDeep from "./rules/noEmptyDefaultsDeep.js";
import noFilterNot from "./rules/noFilterNot.js";
import noFlatten from "./rules/noFlatten.js";
import noImperativeControlFlow from "./rules/noImperativeControlFlow.js";
import noInlineMethodArgument from "./rules/noInlineMethodArgument.js";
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
import noMutableBinding from "./rules/noMutableBinding.js";
import noNestedCallArrow from "./rules/noNestedCallArrow.js";
import noObjectAssignMutation from "./rules/noObjectAssignMutation.js";
import noPassthroughWrapper from "./rules/noPassthroughWrapper.js";
import noPipeChain from "./rules/noPipeChain.js";
import noRedundantPipeForward from "./rules/noRedundantPipeForward.js";
import noSelectorParam from "./rules/noSelectorParam.js";
import noSpreadAccumulator from "./rules/noSpreadAccumulator.js";
import noStrictEquality from "./rules/noStrictEquality.js";
import noTemplatePrependAppend from "./rules/noTemplatePrependAppend.js";
import noTernary from "./rules/noTernary.js";
import noSwitchcaseWithoutDefault from "./rules/noSwitchcaseWithoutDefault.js";
import noSync from "./rules/noSync.js";
import noTwoFnComparison from "./rules/noTwoFnComparison.js";
import noTypeof from "./rules/noTypeof.js";
import preferFind from "./rules/preferFind.js";
import preferFindIndex from "./rules/preferFindIndex.js";
import preferFirstLast from "./rules/preferFirstLast.js";
import preferGet from "./rules/preferGet.js";
import preferIsEmpty from "./rules/preferIsEmpty.js";
import preferKeysValues from "./rules/preferKeysValues.js";
import preferSet from "./rules/preferSet.js";
import preferSize from "./rules/preferSize.js";
import preferVariadicPipe from "./rules/preferVariadicPipe.js";
import preferWhenUnless from "./rules/preferWhenUnless.js";

export const rules = {
  "no-bare-console-stage": noBareConsoleStage,
  "no-block-arrow": noBlockArrow,
  "no-callprop-collection": noCallpropCollection,
  "no-compose-data": noComposeData,
  "no-nested-curried-call": noNestedCurriedCall,
  "no-computed-callprop-argument": noComputedCallpropArgument,
  "no-consecutive-collection-stages": noConsecutiveCollectionStages,
  "no-data-last-combinator": noDataLastCombinator,
  "no-destructure-call": noDestructureCall,
  "no-destructure-pipe-wrapper": noDestructurePipeWrapper,
  "no-dynamic-bracket-lookup": noDynamicBracketLookup,
  "no-eager-combinator": noEagerCombinator,
  "no-eager-computed-pipe": noEagerComputedPipe,
  "no-eager-function-pipe": noEagerFunctionPipe,
  "no-empty-defaults-deep": noEmptyDefaultsDeep,
  "no-filter-not": noFilterNot,
  "no-flatten": noFlatten,
  "no-imperative-control-flow": noImperativeControlFlow,
  "no-inline-method-argument": noInlineMethodArgument,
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
  "no-mutable-binding": noMutableBinding,
  "no-nested-call-arrow": noNestedCallArrow,
  "no-object-assign-mutation": noObjectAssignMutation,
  "no-passthrough-wrapper": noPassthroughWrapper,
  "no-pipe-chain": noPipeChain,
  "no-redundant-pipe-forward": noRedundantPipeForward,
  "no-selector-param": noSelectorParam,
  "no-spread-accumulator": noSpreadAccumulator,
  "no-strict-equality": noStrictEquality,
  "no-template-prepend-append": noTemplatePrependAppend,
  "no-ternary": noTernary,
  "no-switchcase-without-default": noSwitchcaseWithoutDefault,
  "no-sync": noSync,
  "no-two-fn-comparison": noTwoFnComparison,
  "no-typeof": noTypeof,
  "prefer-find": preferFind,
  "prefer-find-index": preferFindIndex,
  "prefer-first-last": preferFirstLast,
  "prefer-get": preferGet,
  "prefer-is-empty": preferIsEmpty,
  "prefer-keys-values": preferKeysValues,
  "prefer-set": preferSet,
  "prefer-size": preferSize,
  "prefer-variadic-pipe": preferVariadicPipe,
  "prefer-when-unless": preferWhenUnless,
};

const plugin = {
  meta: {
    name: "@grucloud/eslint-plugin-rubico",
    version: "0.18.0",
  },
  rules,
  configs: {},
};

export const configs = {
  recommended: [
    {
      plugins: { rubico: plugin },
      rules: {
        "rubico/no-bare-console-stage": "error",
        "rubico/no-block-arrow": "error",
        "rubico/no-callprop-collection": "error",
        "rubico/no-compose-data": "error",
        "rubico/no-nested-curried-call": "error",
        "rubico/no-computed-callprop-argument": "error",
        "rubico/no-consecutive-collection-stages": "error",
        "rubico/no-data-last-combinator": "error",
        "rubico/no-destructure-call": "error",
        "rubico/no-destructure-pipe-wrapper": "error",
        "rubico/no-dynamic-bracket-lookup": "error",
        "rubico/no-eager-combinator": "error",
        "rubico/no-eager-computed-pipe": "error",
        "rubico/no-eager-function-pipe": "error",
        "rubico/no-empty-defaults-deep": "error",
        "rubico/no-filter-not": "error",
        "rubico/no-flatten": "error",
        "rubico/no-imperative-control-flow": "error",
        "rubico/no-inline-method-argument": "error",
        "rubico/no-inline-negation": "error",
        "rubico/no-logical-operators": "error",
        "rubico/no-manual-includes": "error",
        "rubico/no-manual-omit": "error",
        "rubico/no-manual-pick": "error",
        "rubico/no-manual-spread-assign": "error",
        "rubico/no-map-get": "error",
        "rubico/no-map-tap": "error",
        "rubico/no-method-chain": "error",
        "rubico/no-method-wrapper": "error",
        "rubico/no-mutable-binding": "error",
        "rubico/no-nested-call-arrow": "error",
        "rubico/no-object-assign-mutation": "error",
        "rubico/no-passthrough-wrapper": "error",
        "rubico/no-pipe-chain": "error",
        "rubico/no-redundant-pipe-forward": "error",
        "rubico/no-selector-param": "error",
        "rubico/no-spread-accumulator": "error",
        "rubico/no-strict-equality": "error",
        "rubico/no-template-prepend-append": "error",
        "rubico/no-ternary": "error",
        "rubico/no-switchcase-without-default": "error",
        "rubico/no-sync": "error",
        "rubico/no-two-fn-comparison": "error",
        "rubico/no-typeof": "error",
        "rubico/prefer-find": "error",
        "rubico/prefer-find-index": "error",
        "rubico/prefer-first-last": "error",
        "rubico/prefer-get": "error",
        "rubico/prefer-is-empty": "error",
        "rubico/prefer-keys-values": "error",
        "rubico/prefer-set": "error",
        "rubico/prefer-size": "error",
        "rubico/prefer-variadic-pipe": "error",
        "rubico/prefer-when-unless": "error",
      },
    },
  ],
};

plugin.configs = configs;

export default plugin;
