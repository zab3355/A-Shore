import { Component, OnInit, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-login-side-section',
  templateUrl: './login-side-section.component.html',
  styleUrls: ['./login-side-section.component.scss']
})
export class LoginSideSectionComponent implements OnInit {

  @Input() title = '';
  @Input() message = '';

  constructor() { }

  ngOnInit() {
  }

}
