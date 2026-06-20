Pod::Spec.new do |s|
  s.name             = 'HoxboxSecurity'
  s.version          = '1.0.0'
  s.summary          = 'Native security module for HOXBOX IPTV'
  s.description      = <<-DESC
    Provides native iOS security features including:
    - Root/Jailbreak detection
    - Frida detection
    - App integrity verification
    - Secure keychain access
    - Biometric authentication
  DESC
  s.homepage         = 'https://hoxbox.app'
  s.license          = { :type => 'MIT', :file => 'LICENSE' }
  s.author           = { 'HOXBOX' => 'security@hoxbox.app' }
  s.source           = { :git => '', :tag => s.version.to_s }
  
  s.ios.deployment_target = '13.0'
  s.swift_version = '5.0'
  
  s.source_files = '*.swift'
  
  s.dependency 'React-Core'
  
  s.frameworks = 'LocalAuthentication', 'Security'
  
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
