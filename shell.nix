{ pkgs ? import <nixpkgs> {} }:
pkgs.mkShell {
  buildInputs = with pkgs; [
    zip
    unzip
    nodejs_20
  ];
}
