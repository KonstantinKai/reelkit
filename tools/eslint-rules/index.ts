import {
  kLinesBetweenTypeMembersRuleName,
  linesBetweenTypeMembersRule,
} from './rules/lines-between-type-members';
import {
  kFieldsBeforeCallbacksRuleName,
  fieldsBeforeCallbacksRule,
} from './rules/fields-before-callbacks';
import {
  kConstantNamingRuleName,
  constantNamingRule,
} from './rules/constant-naming';
import {
  kJsdocLinkInFileRuleName,
  jsdocLinkInFileRule,
} from './rules/jsdoc-link-in-file';
import {
  kNoChainedMediaPlayRuleName,
  noChainedMediaPlayRule,
} from './rules/no-chained-media-play';

module.exports = {
  rules: {
    [kLinesBetweenTypeMembersRuleName]: linesBetweenTypeMembersRule,
    [kFieldsBeforeCallbacksRuleName]: fieldsBeforeCallbacksRule,
    [kConstantNamingRuleName]: constantNamingRule,
    [kJsdocLinkInFileRuleName]: jsdocLinkInFileRule,
    [kNoChainedMediaPlayRuleName]: noChainedMediaPlayRule,
  },
};
