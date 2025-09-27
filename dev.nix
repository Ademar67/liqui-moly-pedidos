{ pkgs ? import <nixpkgs> {} }:
pkgs.mkShell {
  # Paquetes disponibles en tu shell de desarrollo
  buildInputs = with pkgs; [
    zip
    unzip
    nodejs_20
  ];
}
