import { ESLintUtils } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-no-chained-media-play"
export const kNoChainedMediaPlayRuleName = 'no-chained-media-play';

const isPlayCall = (node: TSESTree.Node): node is TSESTree.CallExpression =>
  node.type === 'CallExpression' &&
  node.arguments.length === 0 &&
  node.callee.type === 'MemberExpression' &&
  !node.callee.computed &&
  node.callee.property.type === 'Identifier' &&
  node.callee.property.name === 'play';

/**
 * `HTMLMediaElement.play()` returns a promise in current browsers, but jsdom
 * and older Safari return `undefined`, so `.play().catch(...)` throws there
 * and takes the video slide down with it. `playVideo` from the binding
 * package always returns a promise; start media through it instead.
 */
export const noChainedMediaPlayRule = ESLintUtils.RuleCreator(() => __filename)(
  {
    name: kNoChainedMediaPlayRuleName,
    meta: {
      type: 'problem',
      docs: {
        description:
          'Forbid chaining on the result of a `.play()` call; start media with `playVideo(video)`.',
      },
      schema: [],
      messages: {
        chainedPlay:
          '`.play()` may return undefined (jsdom, older Safari). Use `playVideo(video)` from the binding package, which always returns a promise.',
      },
    },
    defaultOptions: [],
    create(context) {
      return {
        MemberExpression(node) {
          if (isPlayCall(node.object)) {
            context.report({ node: node.object, messageId: 'chainedPlay' });
          }
        },
      };
    },
  },
);
