import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { kIconMaximize, kIconMinimize } from '@reelkit/angular';
import { RkFullscreenButtonComponent } from './fullscreen-button.component';

const drawnGlyphs = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('svg')).map((svg) =>
    Array.from(svg.querySelectorAll('path')).map((p) => p.getAttribute('d')),
  );

describe('RkFullscreenButtonComponent', () => {
  let fixture: ComponentFixture<RkFullscreenButtonComponent>;
  let component: RkFullscreenButtonComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RkFullscreenButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RkFullscreenButtonComponent);
    component = fixture.componentInstance;
  });

  it('creates the component', () => {
    fixture.componentRef.setInput('isFullscreen', false);
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('renders a button element', () => {
    fixture.componentRef.setInput('isFullscreen', false);
    fixture.detectChanges();
    const button = fixture.debugElement.query(By.css('button'));
    expect(button).toBeTruthy();
  });

  it('button has type="button"', () => {
    fixture.componentRef.setInput('isFullscreen', false);
    fixture.detectChanges();
    const button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.type).toBe('button');
  });

  describe('when not in fullscreen (isFullscreen=false)', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('isFullscreen', false);
      fixture.detectChanges();
    });

    it('draws only the enter-fullscreen icon', () => {
      expect(drawnGlyphs(fixture.nativeElement)).toEqual([[...kIconMaximize]]);
    });

    it('has title "Enter Fullscreen"', () => {
      const button = fixture.debugElement.query(By.css('button'));
      expect(button.nativeElement.getAttribute('title')).toBe(
        'Enter Fullscreen',
      );
    });

    it('has aria-label "Enter Fullscreen"', () => {
      const button = fixture.debugElement.query(By.css('button'));
      expect(button.nativeElement.getAttribute('aria-label')).toBe(
        'Enter Fullscreen',
      );
    });
  });

  describe('when in fullscreen (isFullscreen=true)', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('isFullscreen', true);
      fixture.detectChanges();
    });

    it('draws only the exit-fullscreen icon', () => {
      expect(drawnGlyphs(fixture.nativeElement)).toEqual([[...kIconMinimize]]);
    });

    it('has title "Exit Fullscreen"', () => {
      const button = fixture.debugElement.query(By.css('button'));
      expect(button.nativeElement.getAttribute('title')).toBe(
        'Exit Fullscreen',
      );
    });

    it('has aria-label "Exit Fullscreen"', () => {
      const button = fixture.debugElement.query(By.css('button'));
      expect(button.nativeElement.getAttribute('aria-label')).toBe(
        'Exit Fullscreen',
      );
    });
  });

  it('emits toggled output when button is clicked', () => {
    fixture.componentRef.setInput('isFullscreen', false);
    fixture.detectChanges();

    const toggledSpy = jest.fn();
    component.toggled.subscribe(toggledSpy);

    const button = fixture.debugElement.query(By.css('button'));
    button.nativeElement.click();
    fixture.detectChanges();

    expect(toggledSpy).toHaveBeenCalledTimes(1);
  });

  it('emits toggled output when in fullscreen and button is clicked', () => {
    fixture.componentRef.setInput('isFullscreen', true);
    fixture.detectChanges();

    const toggledSpy = jest.fn();
    component.toggled.subscribe(toggledSpy);

    const button = fixture.debugElement.query(By.css('button'));
    button.nativeElement.click();
    fixture.detectChanges();

    expect(toggledSpy).toHaveBeenCalledTimes(1);
  });

  it('switches title when isFullscreen input changes', () => {
    fixture.componentRef.setInput('isFullscreen', false);
    fixture.detectChanges();
    let button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.getAttribute('title')).toBe('Enter Fullscreen');

    fixture.componentRef.setInput('isFullscreen', true);
    fixture.detectChanges();
    button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.getAttribute('title')).toBe('Exit Fullscreen');
  });
});
