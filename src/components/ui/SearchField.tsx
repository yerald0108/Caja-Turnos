import { Search } from 'lucide-react-native';
import { TextField } from './TextField';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
};

/** Barra de búsqueda con lupa y cruz para limpiar. */
export function SearchField({
  value,
  onChangeText,
  placeholder = 'Buscar por nombre o precio',
}: Props) {
  return (
    <TextField
      icon={Search}
      placeholder={placeholder}
      value={value}
      onChangeText={onChangeText}
      onClear={() => onChangeText('')}
      returnKeyType="search"
      autoCorrect={false}
      autoCapitalize="none"
    />
  );
}