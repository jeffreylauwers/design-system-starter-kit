import { describe, expect, it } from 'vitest';
import { fromConfigName, toConfigName } from './token-loader';

describe('fromConfigName', () => {
  it('splitst op de mode, ook met streepjes in thema en density', () => {
    expect(fromConfigName('start-dark-information-dense')).toEqual({
      theme: 'start',
      mode: 'dark',
      projectType: 'information-dense',
    });
    expect(fromConfigName('gemeente-utrecht-light-default')).toEqual({
      theme: 'gemeente-utrecht',
      mode: 'light',
      projectType: 'default',
    });
  });

  it('is de omkering van toConfigName, ook als het thema op -dark eindigt', () => {
    const config = {
      theme: 'nacht-dark',
      mode: 'light',
      projectType: 'default',
    };
    expect(
      fromConfigName(
        toConfigName(config.theme, config.mode, config.projectType)
      )
    ).toEqual(config);
  });

  it('valt terug op Start light default', () => {
    expect(fromConfigName('')).toEqual({
      theme: 'start',
      mode: 'light',
      projectType: 'default',
    });
  });
});
