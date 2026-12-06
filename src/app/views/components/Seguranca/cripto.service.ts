import { Injectable } from '@angular/core';
import * as CryptoJS from 'crypto-js';

@Injectable({
  providedIn: 'root'
})

export class CriptoService {

  private derivarChave(token: any) {
    return CryptoJS.SHA256(String(token || ''));
  }

  private derivarIv(token: any) {
    return CryptoJS.MD5(String(token || ''));
  }

  Criptografa(token: any, value: any) {
    const key = this.derivarChave(token);
    const iv = this.derivarIv(token);
    const encrypted = CryptoJS.AES.encrypt(
      JSON.stringify(value), key, {
        keySize: 16,
        iv: iv,
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7
      });
    return encrypted.toString();
  }

  Descriptografa(token: any, value: any) {
    if (!value) {
      return '';
    }
    const key = this.derivarChave(token);
    const iv = this.derivarIv(token);

    return CryptoJS.AES.decrypt(
      value, key, {
        keySize: 16,
        iv: iv,
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7
      }).toString(CryptoJS.enc.Utf8);
  }
}
