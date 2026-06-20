/**
 * HOXBOX - Real VPN/Proxy/Tor Detection Service
 * Production-ready implementation
 */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface VPNDetectionResult {
  isVpn: boolean;
  isProxy: boolean;
  isTor: boolean;
  confidence: number;
  detectionMethods: string[];
  riskScore: number;
}

@Injectable()
export class VPNDetectorService {
  constructor(private configService: ConfigService) {}

  // Known VPN/Proxy ASN numbers
  private readonly VPN_ASN = [
    '4755',
    '9009',
    '200052',
    '397421',
    '1680',
    '3786',
    '50095',
    '202053',
  ];

  // Known hosting/datacenter providers
  private readonly HOSTING_ASN = [
    '63949',
    '15169',
    '45090',
    '13335',
    '20940',
    '8075',
    '22822',
    '27355',
    '39421',
  ];

  async detectVPN(ip: string): Promise<VPNDetectionResult> {
    const detectionMethods: string[] = [];
    let riskScore = 0;

    if (this.isPrivateIP(ip)) {
      return {
        isVpn: false,
        isProxy: false,
        isTor: false,
        confidence: 1.0,
        detectionMethods: ['PRIVATE_IP'],
        riskScore: 0,
      };
    }

    // Method 1: Datacenter IP ranges
    if (this.isDatacenterIP(ip)) {
      detectionMethods.push('DATACENTER_RANGE');
      riskScore += 25;
    }

    // Method 2: External API (IPQualityScore)
    const apiCheck = await this.checkExternalAPI(ip);
    if (apiCheck.isVpn) {
      detectionMethods.push('EXTERNAL_API_VPN');
      riskScore += 60;
    }
    if (apiCheck.isProxy) {
      detectionMethods.push('EXTERNAL_API_PROXY');
      riskScore += 50;
    }
    if (apiCheck.isTor) {
      detectionMethods.push('EXTERNAL_API_TOR');
      riskScore += 70;
    }

    // Method 3: ASN check
    const asnCheck = await this.checkASN(ip);
    if (asnCheck.isVpnAsn) {
      detectionMethods.push('VPN_ASN');
      riskScore += 50;
    }
    if (asnCheck.isHosting) {
      detectionMethods.push('HOSTING_ASN');
      riskScore += 30;
    }

    const confidence = Math.min(0.95, 0.3 + detectionMethods.length * 0.15);

    return {
      isVpn: riskScore >= 50,
      isProxy: riskScore >= 40,
      isTor: detectionMethods.includes('EXTERNAL_API_TOR'),
      confidence,
      detectionMethods,
      riskScore: Math.min(100, riskScore),
    };
  }

  private isPrivateIP(ip: string): boolean {
    return (
      ip.startsWith('127.') ||
      ip.startsWith('10.') ||
      ip.startsWith('192.168.') ||
      (ip.startsWith('172.') &&
        parseInt(ip.split('.')[1]) >= 16 &&
        parseInt(ip.split('.')[1]) <= 31)
    );
  }

  private isDatacenterIP(ip: string): boolean {
    const datacenterRanges = [
      ['3.0.0.0', '3.255.255.255'],
      ['13.0.0.0', '13.255.255.255'],
      ['34.0.0.0', '34.255.255.255'],
      ['35.0.0.0', '35.255.255.255'],
      ['104.0.0.0', '104.255.255.255'],
    ];
    const ipNum = this.ipToNumber(ip);
    return datacenterRanges.some(
      ([s, e]) => ipNum >= this.ipToNumber(s) && ipNum <= this.ipToNumber(e),
    );
  }

  private ipToNumber(ip: string): number {
    return ip.split('.').reduce((acc, part) => ((acc << 8) >>> 0) + Number(part), 0) >>> 0;
  }

  private async checkASN(ip: string): Promise<{ isVpnAsn: boolean; isHosting: boolean }> {
    try {
      const response = await fetch(`https://ipinfo.io/${ip}/json`);
      if (response.ok) {
        const data = await response.json();
        const asn = data.asn?.replace('AS', '') || '';
        return {
          isVpnAsn: this.VPN_ASN.includes(asn),
          isHosting: this.HOSTING_ASN.some((h) => data.asn?.includes(h)),
        };
      }
    } catch {
      /* ignore */
    }
    return { isVpnAsn: false, isHosting: false };
  }

  private async checkExternalAPI(
    ip: string,
  ): Promise<{ isVpn: boolean; isProxy: boolean; isTor: boolean }> {
    try {
      const apiKey = this.configService.get<string>('IP_QUALITY_SCORE_API_KEY');
      if (!apiKey) return { isVpn: false, isProxy: false, isTor: false };

      const response = await fetch(
        `https://ipqualityscore.com/api/json/ip/${apiKey}/${ip}?strictness=1&allow_public_access=true`,
      );
      if (response.ok) {
        const data = await response.json();
        return { isVpn: data.vpn === true, isProxy: data.proxy === true, isTor: data.tor === true };
      }
    } catch {
      /* ignore */
    }
    return { isVpn: false, isProxy: false, isTor: false };
  }
}
