import { RuleTester } from '@typescript-eslint/rule-tester';
import type { RuleTesterConfig } from '@typescript-eslint/rule-tester';
import {
  noChainedMediaPlayRule,
  kNoChainedMediaPlayRuleName,
} from './no-chained-media-play';

const ruleTester = new RuleTester({
  languageOptions: {
    parser: require('@typescript-eslint/parser'),
  },
} as RuleTesterConfig);

ruleTester.run(
  kNoChainedMediaPlayRuleName,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  noChainedMediaPlayRule as any,
  {
    valid: [
      { code: `playVideo(video).catch(noop);` },
      { code: `playVideo(shared.getVideo()).catch(() => onError());` },
      // Slideshow controllers expose a play() that returns nothing to chain on
      { code: `controller.play();` },
      { code: `const play = () => innerApi.value?.play();` },
      // The helper itself wraps the raw call without chaining on it
      { code: `Promise.resolve(video.play());` },
      // play with arguments is not the media element method
      { code: `audio.play(sound).then(done);` },
    ],
    invalid: [
      {
        code: `video.play().catch(noop);`,
        errors: [{ messageId: 'chainedPlay', line: 1, column: 1 }],
      },
      {
        code: `sharedVideo.getVideo().play().catch(noop);`,
        errors: [{ messageId: 'chainedPlay' }],
      },
      {
        code: `video.play()?.catch(noop);`,
        errors: [{ messageId: 'chainedPlay' }],
      },
      {
        code: `this.videoEl!.play().then(() => ready());`,
        errors: [{ messageId: 'chainedPlay' }],
      },
      {
        code: `
if (isVideo) {
  sharedStoryVideo().play().catch(noop);
}`,
        errors: [{ messageId: 'chainedPlay', line: 3 }],
      },
    ],
  },
);
