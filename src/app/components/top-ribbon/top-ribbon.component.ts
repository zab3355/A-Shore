import { Component, OnInit, ViewContainerRef, ViewChild, Input, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { LoginComponent } from 'src/app/pages/login/login.component';
import { ConstantsService } from 'src/app/services/constants.service';
import { UserService } from 'src/app/services/user.service';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
    selector: 'app-top-ribbon',
    templateUrl: './top-ribbon.component.html',
    styleUrls: ['./top-ribbon.component.scss']
  })
export class TopRibbonComponent implements OnInit {

  user = {
    id: '',
    username: ''
  };

    constructor(private router: Router, private constantsService: ConstantsService, private userService: UserService) { }
    name = '';

    @ViewChild(LoginComponent) login: LoginComponent;

    ngOnInit() {
      this.name = ConstantsService.getUsername();
    }

    editSettings(){

    }

    readNotifs(){

    }
}


