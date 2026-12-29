import { useState } from 'react';
import { Autocomplete, InputAdornment, ListItem, ListItemText, TextField } from '@mui/material';
import { Search } from '@mui/icons-material';
import { visiblePatients } from '@/lib/access';
import { age, fullName, normalize } from '@/lib/format';
import { useRouter } from '@/lib/router';
import { useSession } from '@/store/DemoStore';

export function PatientSearch() {
  const { state, user } = useSession();
  const { push } = useRouter();
  const [text, setText] = useState('');
  return (
    <Autocomplete
      size="small"
      options={visiblePatients(state, user)}
      value={null}
      inputValue={text}
      onInputChange={(_, v, reason) => setText(reason === 'input' ? v : '')}
      onChange={(_, patient) => patient && push(`/pacijenti/${patient.id}`)}
      getOptionLabel={fullName}
      getOptionKey={(p) => p.id}
      filterOptions={(list, { inputValue }) => {
        const q = normalize(inputValue);
        return list.filter((p) => normalize(`${fullName(p)} ${p.phone.replace(/\s/g, '')}`).includes(q)).slice(0, 8);
      }}
      noOptionsText="Nema takvog pacijenta"
      popupIcon={null}
      renderOption={({ key, ...props }, p) => (
        <ListItem key={key} {...props}><ListItemText primary={fullName(p)} secondary={`${age(p.birthDate)} god, ${p.phone}`} /></ListItem>
      )}
      renderInput={(params) => (
        <TextField {...params} placeholder="Pretraga pacijenata" slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'aria-label': 'Pretraga pacijenata' }, input: { ...params.slotProps.input, startAdornment: <InputAdornment position="start"><Search /></InputAdornment> } }} />
      )}
      sx={{ width: '100%', maxWidth: 420 }}
    />
  );
}
