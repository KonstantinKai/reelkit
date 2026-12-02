import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { kIconX } from '@reelkit/angular';
import { RkCloseButtonComponent } from './close-button.component';

describe('RkCloseButtonComponent', () => {
  let fixture: ComponentFixture<RkCloseButtonComponent>;
  let component: RkCloseButtonComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RkCloseButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RkCloseButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates the component', () => {
    expect(component).toBeTruthy();
  });

  it('renders a button element', () => {
    const button = fixture.debugElement.query(By.css('button'));
    expect(button).toBeTruthy();
  });

  it('button has type="button" to prevent form submission', () => {
    const button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.type).toBe('button');
  });

  it('button has aria-label="Close gallery"', () => {
    const button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.getAttribute('aria-label')).toBe(
      'Close gallery',
    );
  });

  it('button has title="Close (Esc)"', () => {
    const button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.getAttribute('title')).toBe('Close (Esc)');
  });

  it('applies default className "rk-lightbox-close"', () => {
    const button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.className).toContain('rk-lightbox-close');
  });

  it('applies custom className when className input is set', () => {
    fixture.componentRef.setInput('className', 'my-custom-close-btn');
    fixture.detectChanges();

    const button = fixture.debugElement.query(By.css('button'));
    expect(button.nativeElement.className).toContain('my-custom-close-btn');
  });

  it('draws the default close icon at 24px', () => {
    const svg = fixture.nativeElement.querySelector('button svg');
    expect(svg.getAttribute('width')).toBe('24');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(
      Array.from(svg.querySelectorAll('path')).map((p) =>
        (p as Element).getAttribute('d'),
      ),
    ).toEqual([...kIconX]);
  });

  it('emits clicked output when button is clicked', () => {
    const clickedSpy = jest.fn();
    component.clicked.subscribe(clickedSpy);

    const button = fixture.debugElement.query(By.css('button'));
    button.nativeElement.click();
    fixture.detectChanges();

    expect(clickedSpy).toHaveBeenCalledTimes(1);
  });

  it('emits clicked output on multiple clicks', () => {
    const clickedSpy = jest.fn();
    component.clicked.subscribe(clickedSpy);

    const button = fixture.debugElement.query(By.css('button'));
    button.nativeElement.click();
    button.nativeElement.click();
    button.nativeElement.click();

    expect(clickedSpy).toHaveBeenCalledTimes(3);
  });
});
