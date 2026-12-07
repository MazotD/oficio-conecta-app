import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  standalone: true,
  imports: [],
  selector: 'app-search-bar',
  styleUrl: './search-bar.css',
  templateUrl: './search-bar.html',
})
export class SearchBar {

  // TEXTO PERSONALIZADO DEL BUSCADOR
  @Input() placeholder: string = 'Buscar...';

  // ENVIAR TEXTO AL COMPONENTE PADRE
  @Output() searchText = new EventEmitter<string>();

  // BUSCAR
  search(busq: HTMLInputElement): void {
    const parametro = busq.value.toLowerCase().trim();
    this.searchText.emit(parametro);
  }

  // LIMPIAR BÚSQUEDA
  clearSearch(busq: HTMLInputElement): void {
    busq.value = '';
    this.searchText.emit('');
  }
}