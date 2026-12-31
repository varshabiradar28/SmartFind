import { supabase } from './lib/supabaseClient'

async function testConnection() {
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    console.error('Supabase error:', error.message)
  } else {
    console.log('Supabase connection successful!')
    console.log('Session:', data.session)
  }
}

testConnection()